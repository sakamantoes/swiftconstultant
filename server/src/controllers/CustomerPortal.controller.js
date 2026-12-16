import { Customer } from '../models/customers.models.js';
import { Enquiry } from '../models/enquiries.models.js';
import { ServiceRequest } from '../models/reservations.models.js';
import { ChatConversation, ChatMessage } from '../models/operations.models.js';
import { User } from '../models/auth.models.js';

export async function getCustomerDashboard(req, res, next) {
    try {
        const { limit } = req.validated.query;
        const [customer, enquiries, requests, chats] = await Promise.all([
            Customer.findByPk(req.customer.id),
            Enquiry.findAll({
                where: { customerId: req.customer.id },
                attributes: ['id', 'reference', 'category', 'subject', 'status', 'createdAt', 'updatedAt'],
                limit,
                order: [['createdAt', 'DESC']],
            }),
            ServiceRequest.findAll({
                where: { customerId: req.customer.id },
                attributes: ['id', 'reference', 'type', 'status', 'details', 'externalReference', 'followUpAt', 'confirmedAt', 'isPaid', 'createdAt', 'updatedAt'],
                limit,
                order: [['createdAt', 'DESC']],
            }),
            ChatConversation.findAll({
                where: { customerId: req.customer.id },
                include: [
                    { model: ChatMessage, as: 'messages', separate: true, limit: 100, order: [['createdAt', 'ASC']] },
                    { model: User, as: 'assignee', attributes: ['id', 'firstName', 'lastName'], required: false },
                    { association: 'enquiry', attributes: ['id', 'reference', 'status'], required: false },
                ],
                limit,
                order: [['lastMessageAt', 'DESC'], ['createdAt', 'DESC']],
            }),
        ]);

        if (!customer) {
            return res.status(401).json({ message: 'Customer account is unavailable.' });
        }

        return res.status(200).json({ data: { customer, enquiries, requests, chats } });
    } catch (error) {
        return next(error);
    }
}

export async function updateCustomerProfile(req, res, next) {
    try {
        await req.customer.update(req.validated.body);
        return res.status(200).json({ data: req.customer });
    } catch (error) {
        return next(error);
    }
}
