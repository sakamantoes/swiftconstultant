import express from 'express';
import { authenticate, authorizeRoles } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
    closeChatConversation,
    createChatConversation,
    getChatConversation,
    listChatConversations,
    startEnquiryChat,
    updateChatConversation,
} from '../controllers/Chat.controller.js';
import {
    chatAssignSchema,
    chatConversationCreateSchema,
    chatConversationIdSchema,
    chatConversationQuerySchema,
} from '../validators/chat.schemas.js';
import { enquiryIdSchema } from '../validators/request.schemas.js';
import { optionallyAuthenticateCustomer } from '../middlewares/customer-auth.middleware.js';

const router = express.Router();
const chatRoles = ['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'CUSTOMER_SUPPORT', 'CONSULTANT', 'RESERVATION_OFFICER'];

router.post('/chat/conversations', optionallyAuthenticateCustomer, validate(chatConversationCreateSchema), createChatConversation);
router.post('/admin/enquiries/:id/chat', authenticate, authorizeRoles(...chatRoles), validate(enquiryIdSchema, 'params'), startEnquiryChat);
router.get(
    '/admin/chat/conversations',
    authenticate,
    authorizeRoles(...chatRoles),
    validate(chatConversationQuerySchema, 'query'),
    listChatConversations,
);
router.get(
    '/admin/chat/conversations/:id',
    authenticate,
    authorizeRoles(...chatRoles),
    validate(chatConversationIdSchema, 'params'),
    getChatConversation,
);
router.patch(
    '/admin/chat/conversations/:id/assignee',
    authenticate,
    authorizeRoles(...chatRoles),
    validate(chatConversationIdSchema, 'params'),
    validate(chatAssignSchema),
    updateChatConversation,
);
router.patch(
    '/admin/chat/conversations/:id/close',
    authenticate,
    authorizeRoles(...chatRoles),
    validate(chatConversationIdSchema, 'params'),
    closeChatConversation,
);

export default router;
