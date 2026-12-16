import { User } from '../models/auth.models.js';
import { ChatConversation, ChatMessage, Notification } from '../models/operations.models.js';
import { Enquiry } from '../models/enquiries.models.js';
import { notifyOperations } from '../services/operations-notification.service.js';

function pagination(page, limit, count) {
    return { page, limit, totalItems: count, totalPages: Math.ceil(count / limit) };
}

export async function createChatConversation(req, res, next) {
    try {
        const details = { ...req.validated.body };
        if (req.customer) {
            details.customerId = req.customer.id;
            details.visitorName = `${req.customer.firstName} ${req.customer.lastName}`;
            details.visitorEmail = req.customer.email;
        }
        const conversation = await ChatConversation.create(details);
        await notifyOperations({
            type: 'NEW_CHAT',
            title: 'New customer chat',
            message: `${conversation.visitorName || conversation.visitorEmail || 'A website visitor'} started a chat.`,
            resourceType: 'chat_conversation',
            resourceId: conversation.id,
            specialty: 'ENQUIRY',
        });
        return res.status(201).json({
            data: {
                id: conversation.id,
                status: conversation.status,
                socketEvent: 'chat:message',
            },
        });
    } catch (error) {
        return next(error);
    }
}

export async function startEnquiryChat(req, res, next) {
    try {
        const enquiry = await Enquiry.findByPk(req.validated.params.id, {
            include: [{ association: 'customer' }],
        });
        if (!enquiry) return res.status(404).json({ message: 'Enquiry not found.' });
        let conversation = await ChatConversation.findOne({ where: { enquiryId: enquiry.id, status: 'OPEN' } });
        if (!conversation) {
            conversation = await ChatConversation.create({
                visitorName: `${enquiry.customer.firstName} ${enquiry.customer.lastName}`,
                visitorEmail: enquiry.customer.email,
                customerId: enquiry.customerId,
                enquiryId: enquiry.id,
                assignedTo: enquiry.assignedTo,
            });
            if (enquiry.assignedTo) {
                await Notification.create({
                    userId: enquiry.assignedTo,
                    type: 'CHAT_STARTED_FOR_ENQUIRY',
                    title: 'A customer chat is ready',
                    message: `Open chat for enquiry ${enquiry.reference}.`,
                    resourceType: 'chat_conversation',
                    resourceId: conversation.id,
                });
            }
        }
        return res.status(201).json({ data: { id: conversation.id, status: conversation.status } });
    } catch (error) {
        return next(error);
    }
}

export async function getCustomerChat(req, res, next) {
    try {
        const conversation = await ChatConversation.findOne({
            where: { id: req.params.id, customerId: req.customer.id },
            include: [{ model: ChatMessage, as: 'messages', separate: true, limit: 200, order: [['createdAt', 'ASC']] }],
        });
        if (!conversation) return res.status(404).json({ message: 'Chat conversation not found.' });
        return res.status(200).json({ data: conversation });
    } catch (error) {
        return next(error);
    }
}

export async function reopenCustomerChat(req, res, next) {
    try {
        const conversation = await ChatConversation.findOne({
            where: { id: req.validated.params.id, customerId: req.customer.id },
        });
        if (!conversation) return res.status(404).json({ message: 'Chat conversation not found.' });
        if (conversation.status === 'CLOSED') {
            await conversation.update({ status: 'OPEN' });
            if (conversation.assignedTo) {
                await Notification.create({
                    userId: conversation.assignedTo,
                    type: 'CUSTOMER_CHAT_REOPENED',
                    title: 'A customer continued a previous chat',
                    message: `The customer reopened a conversation with ${conversation.visitorName || conversation.visitorEmail || 'a customer'}.`,
                    resourceType: 'chat_conversation',
                    resourceId: conversation.id,
                });
            }
            await notifyOperations({
                type: 'CUSTOMER_CHAT_REOPENED',
                title: 'A customer continued a previous chat',
                message: `${conversation.visitorName || conversation.visitorEmail || 'A customer'} reopened a support conversation.`,
                resourceType: 'chat_conversation',
                resourceId: conversation.id,
                specialty: 'ENQUIRY',
            });
        }
        return res.status(200).json({ data: { id: conversation.id, status: conversation.status } });
    } catch (error) {
        return next(error);
    }
}

export async function listChatConversations(req, res, next) {
    try {
        const { page, limit, status } = req.validated.query;
        const where = status ? { status } : {};
        const { count, rows } = await ChatConversation.findAndCountAll({
            where,
            include: [
                { model: User, as: 'assignee', attributes: ['id', 'firstName', 'lastName'], required: false },
                { association: 'enquiry', attributes: ['id', 'reference', 'status'], required: false },
            ],
            limit,
            offset: (page - 1) * limit,
            order: [['lastMessageAt', 'DESC'], ['createdAt', 'DESC']],
            distinct: true,
        });
        return res.status(200).json({ data: rows, pagination: pagination(page, limit, count) });
    } catch (error) {
        return next(error);
    }
}

export async function getChatConversation(req, res, next) {
    try {
        const conversation = await ChatConversation.findByPk(req.validated.params.id, {
            include: [
                { model: User, as: 'assignee', attributes: ['id', 'firstName', 'lastName'], required: false },
                { association: 'enquiry', attributes: ['id', 'reference', 'status'], required: false },
                {
                    model: ChatMessage,
                    as: 'messages',
                    separate: true,
                    limit: 200,
                    order: [['createdAt', 'ASC']],
                },
            ],
        });
        if (!conversation) {
            return res.status(404).json({ message: 'Chat conversation not found.' });
        }
        return res.status(200).json({ data: conversation });
    } catch (error) {
        return next(error);
    }
}

export async function updateChatConversation(req, res, next) {
    try {
        const conversation = await ChatConversation.findByPk(req.validated.params.id);
        if (!conversation) {
            return res.status(404).json({ message: 'Chat conversation not found.' });
        }

        const { assignedTo } = req.validated.body;
        const changedAssignee = assignedTo && assignedTo !== conversation.assignedTo;
        if (assignedTo) {
            const assignee = await User.findByPk(assignedTo, { attributes: ['id', 'isActive', 'firstName', 'lastName'] });
            if (!assignee || !assignee.isActive) {
                return res.status(400).json({ message: 'Select an active staff member.' });
            }
        }
        await conversation.update({ assignedTo });
        if (changedAssignee) {
            await Notification.create({
                userId: assignedTo,
                type: 'CHAT_ASSIGNED',
                title: 'Customer chat assigned to you',
                message: `A conversation with ${conversation.visitorName || conversation.visitorEmail || 'a visitor'} is assigned to you.`,
                resourceType: 'chat_conversation',
                resourceId: conversation.id,
            });
        }
        await conversation.reload({ include: [{ model: User, as: 'assignee', attributes: ['id', 'firstName', 'lastName'] }] });
        return res.status(200).json({ data: conversation });
    } catch (error) {
        return next(error);
    }
}

export async function closeChatConversation(req, res, next) {
    try {
        const conversation = await ChatConversation.findByPk(req.validated.params.id);
        if (!conversation) {
            return res.status(404).json({ message: 'Chat conversation not found.' });
        }
        await conversation.update({ status: 'CLOSED' });
        return res.status(200).json({ data: conversation });
    } catch (error) {
        return next(error);
    }
}
