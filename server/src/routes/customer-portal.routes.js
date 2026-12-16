import express from 'express';
import { getCustomerDashboard, updateCustomerProfile } from '../controllers/CustomerPortal.controller.js';
import { getCustomerChat, reopenCustomerChat } from '../controllers/Chat.controller.js';
import { authenticateCustomer } from '../middlewares/customer-auth.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { chatConversationIdSchema } from '../validators/chat.schemas.js';
import {
    customerDashboardQuerySchema,
    customerProfileUpdateSchema,
} from '../validators/customer-auth.schemas.js';

const router = express.Router();

router.get('/dashboard', authenticateCustomer, validate(customerDashboardQuerySchema, 'query'), getCustomerDashboard);
router.patch('/profile', authenticateCustomer, validate(customerProfileUpdateSchema), updateCustomerProfile);
router.get('/chats/:id', authenticateCustomer, validate(chatConversationIdSchema, 'params'), getCustomerChat);
router.post('/chats/:id/reopen', authenticateCustomer, validate(chatConversationIdSchema, 'params'), reopenCustomerChat);

export default router;
