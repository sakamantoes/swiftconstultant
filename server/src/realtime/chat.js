import { Server } from 'socket.io';
import { User } from '../models/auth.models.js';
import { ChatConversation, ChatMessage, Notification } from '../models/operations.models.js';
import { envConfig } from '../config/constant.js';
import { sequelize } from '../config/db.js';
import { verifyAccessToken } from '../utils/jwt.js';
import { verifyCustomerAccessToken } from '../utils/jwt.js';
import { Customer } from '../models/customers.models.js';
import { sendStaffFirstResponseEmail } from '../services/email.service.js';

const staffRoles = new Set(['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'CUSTOMER_SUPPORT', 'CONSULTANT', 'RESERVATION_OFFICER']);
const messageLimit = 30;
const messageWindowMs = 60 * 1000;

export function initializeChat(httpServer) {
    const io = new Server(httpServer, {
        cors: {
            origin: envConfig.CORS_ORIGINS.length ? envConfig.CORS_ORIGINS : '*',
            methods: ['GET', 'POST'],
        },
        maxHttpBufferSize: 16 * 1024,
    });

    io.use(async (socket, next) => {
        try {
            const { conversationId, accessToken, customerAccessToken } = socket.handshake.auth ?? {};
            if (typeof conversationId !== 'string') {
                return next(new Error('A conversation ID is required.'));
            }

            const conversation = await ChatConversation.findByPk(conversationId);
            if (!conversation || conversation.status !== 'OPEN') {
                return next(new Error('Chat conversation is unavailable.'));
            }

            if (customerAccessToken) {
                const { userId } = verifyCustomerAccessToken(customerAccessToken);
                const customer = await Customer.findByPk(userId);
                if (!customer || conversation.customerId !== customer.id) {
                    return next(new Error('Customer authentication is required for this chat.'));
                }
                socket.data.chatUser = { id: customer.id, type: 'VISITOR' };
            } else if (accessToken) {
                const { userId } = verifyAccessToken(accessToken);
                const user = await User.findByPk(userId);
                if (!user || !user.isActive || !staffRoles.has(user.role)) {
                    return next(new Error('Staff authentication is required for this chat.'));
                }
                socket.data.chatUser = { id: user.id, type: 'STAFF' };
            } else {
                socket.data.chatUser = { id: null, type: 'VISITOR' };
            }
            socket.data.conversationId = conversation.id;
            socket.data.messageTimestamps = [];
            return next();
        } catch (error) {
            if (error?.name !== 'JsonWebTokenError' && error?.name !== 'TokenExpiredError') {
                console.error('Chat connection authorization failed:', error?.name || 'UnknownError');
            }
            return next(new Error('Unable to authorize this chat connection.'));
        }
    });

    io.on('connection', (socket) => {
        const room = `conversation:${socket.data.conversationId}`;
        socket.join(room);

        socket.on('chat:message', async (payload, acknowledge) => {
            const respond = typeof acknowledge === 'function' ? acknowledge : () => {};
            const now = Date.now();
            socket.data.messageTimestamps = socket.data.messageTimestamps.filter(
                (timestamp) => now - timestamp < messageWindowMs,
            );
            if (socket.data.messageTimestamps.length >= messageLimit) {
                respond({ error: 'Message rate limit exceeded.' });
                return;
            }
            if (!payload || typeof payload.message !== 'string') {
                respond({ error: 'Message text is required.' });
                return;
            }
            const message = payload.message.trim();
            if (message.length < 1 || message.length > 2000) {
                respond({ error: 'Messages must be between 1 and 2000 characters.' });
                return;
            }

            socket.data.messageTimestamps.push(now);
            try {
                let savedMessage;
                let firstStaffResponse = false;
                let responseRecipient = null;
                await sequelize.transaction(async (transaction) => {
                    const conversation = await ChatConversation.findByPk(socket.data.conversationId, {
                        transaction,
                        lock: transaction.LOCK.UPDATE,
                    });
                    if (!conversation || conversation.status !== 'OPEN') {
                        throw new Error('Chat conversation is closed.');
                    }
                    if (socket.data.chatUser.type === 'STAFF') {
                        const previousStaffReplies = await ChatMessage.count({
                            where: { conversationId: conversation.id, senderType: 'STAFF' },
                            transaction,
                        });
                        firstStaffResponse = previousStaffReplies === 0;
                        if (firstStaffResponse) {
                            responseRecipient = {
                                customerId: conversation.customerId,
                                email: conversation.visitorEmail,
                                name: conversation.visitorName,
                            };
                        }
                    }
                    savedMessage = await ChatMessage.create({
                        conversationId: conversation.id,
                        senderType: socket.data.chatUser.type,
                        senderId: socket.data.chatUser.id,
                        message,
                    }, { transaction });
                    await conversation.update({ lastMessageAt: new Date() }, { transaction });
                    if (socket.data.chatUser.type === 'VISITOR' && conversation.assignedTo) {
                        await Notification.create({
                            userId: conversation.assignedTo,
                            type: 'CHAT_MESSAGE_RECEIVED',
                            title: 'Customer replied in chat',
                            message: `A customer sent a new message${conversation.visitorName ? ` from ${conversation.visitorName}` : ''}.`,
                            resourceType: 'chat_conversation',
                            resourceId: conversation.id,
                        }, { transaction });
                    }
                });
                const data = savedMessage.toJSON();
                io.to(room).emit('chat:message', data);
                respond({ data });
                if (firstStaffResponse && responseRecipient) {
                    try {
                        const customer = responseRecipient.customerId
                            ? await Customer.findByPk(responseRecipient.customerId)
                            : responseRecipient.email
                                ? await Customer.findOne({ where: { email: responseRecipient.email } })
                                : null;
                        const staffMember = await User.findByPk(socket.data.chatUser.id, {
                            attributes: ['firstName', 'lastName'],
                        });
                        const staffName = staffMember ? `${staffMember.firstName} ${staffMember.lastName}` : 'A SwiftLux advisor';
                        await sendStaffFirstResponseEmail({
                            to: customer?.email || responseRecipient.email,
                            firstName: customer?.firstName || responseRecipient.name?.split(/\s+/)[0],
                            staffName,
                        });
                    } catch (emailError) {
                        console.error('First chat response email could not be prepared:', emailError?.name || 'UnknownError');
                    }
                }
            } catch (error) {
                console.error('Chat message could not be saved:', error?.name || 'UnknownError');
                respond({ error: 'Unable to send this message.' });
            }
        });
    });

    return io;
}
