import { Op } from 'sequelize';
import { randomUUID } from 'node:crypto';
import { sequelize } from '../config/db.js';
import { User } from '../models/auth.models.js';
import { Customer } from '../models/customers.models.js';
import {
    ServiceRequest,
    ServiceRequestNote,
    ServiceRequestStatusHistory,
} from '../models/reservations.models.js';
import { Notification } from '../models/operations.models.js';
import { findOrCreateCustomer } from '../services/customer.service.js';
import { sendReceiptTicketConfirmation, sendRequestReceipt, sendStatusUpdate } from '../services/email.service.js';
import { findServiceSpecialist, notifyOperations } from '../services/operations-notification.service.js';

function createReference() {
    return `SR-${new Date().getFullYear()}-${randomUUID().replace(/-/g, '').slice(0, 12).toUpperCase()}`;
}

function getPagination(page, limit, count) {
    return { page, limit, totalItems: count, totalPages: Math.ceil(count / limit) };
}

async function validateAssignee(assignedTo, res) {
    if (!assignedTo) {
        return true;
    }

    const user = await User.findByPk(assignedTo, { attributes: ['id', 'isActive'] });
    if (!user || !user.isActive) {
        res.status(400).json({ message: 'Select an active staff member.' });
        return false;
    }

    return true;
}

export async function createServiceRequest(type, req, res, next) {
    try {
        const { firstName, lastName, email, phone, ...details } = req.validated.body;
        const { customer } = await findOrCreateCustomer({ firstName, lastName, email, phone });
        const specialist = await findServiceSpecialist(type);
        const serviceRequest = await ServiceRequest.create({
            customerId: customer.id,
            reference: createReference(),
            type,
            status: specialist ? 'ASSIGNED' : 'NEW',
            ...(specialist ? { assignedTo: specialist.id } : {}),
            details,
        });
        await notifyOperations({
            type: 'NEW_SERVICE_REQUEST',
            title: `New ${type.toLowerCase()} request`,
            message: `Request ${serviceRequest.reference} needs an advisor.`,
            resourceType: 'service_request',
            resourceId: serviceRequest.id,
            specialty: type,
        });
        const emailDelivery = await sendRequestReceipt({
            to: customer.email,
            firstName: customer.firstName,
            reference: serviceRequest.reference,
            type,
        });

        return res.status(201).json({
            message: 'Your request has been received.',
            data: {
                reference: serviceRequest.reference,
                type: serviceRequest.type,
                status: serviceRequest.status,
                emailSent: emailDelivery.sent,
            },
        });
    } catch (error) {
        return next(error);
    }
}

export async function listServiceRequests(req, res, next) {
    try {
        const { page, limit, type, status, search } = req.validated.query;
        const where = {};
        if (type) where.type = type;
        if (status) where.status = status;
        if (search) {
            where[Op.or] = [
                { reference: { [Op.like]: `%${search}%` } },
                { externalReference: { [Op.like]: `%${search}%` } },
            ];
        }

        const { count, rows } = await ServiceRequest.findAndCountAll({
            where,
            include: [
                { model: Customer, as: 'customer' },
                { model: User, as: 'assignee', attributes: ['id', 'firstName', 'lastName', 'email', 'role'] },
            ],
            limit,
            offset: (page - 1) * limit,
            order: [['createdAt', 'DESC']],
            distinct: true,
        });

        return res.status(200).json({ data: rows, pagination: getPagination(page, limit, count) });
    } catch (error) {
        return next(error);
    }
}

export async function getServiceRequest(req, res, next) {
    try {
        const serviceRequest = await ServiceRequest.findByPk(req.validated.params.id, {
            include: [
                { model: Customer, as: 'customer' },
                { model: User, as: 'assignee', attributes: ['id', 'firstName', 'lastName', 'email', 'role'] },
                {
                    model: ServiceRequestStatusHistory,
                    as: 'statusHistory',
                    include: [{ model: User, as: 'actor', attributes: ['id', 'firstName', 'lastName'] }],
                },
                {
                    model: ServiceRequestNote,
                    as: 'notes',
                    include: [{ model: User, as: 'author', attributes: ['id', 'firstName', 'lastName'] }],
                },
            ],
        });

        if (!serviceRequest) {
            return res.status(404).json({ message: 'Service request not found.' });
        }

        return res.status(200).json({ data: serviceRequest });
    } catch (error) {
        return next(error);
    }
}

export async function updateServiceRequest(req, res, next) {
    try {
        const serviceRequest = await ServiceRequest.findByPk(req.validated.params.id);
        if (!serviceRequest) {
            return res.status(404).json({ message: 'Service request not found.' });
        }

        const { note, ...changes } = req.validated.body;
        if (Object.hasOwn(changes, 'assignedTo') && !(await validateAssignee(changes.assignedTo, res))) {
            return;
        }

        const previousStatus = serviceRequest.status;
        const wasPaid = Boolean(serviceRequest.isPaid);
        const newAssignee = changes.assignedTo && changes.assignedTo !== serviceRequest.assignedTo
            ? changes.assignedTo
            : null;
        await sequelize.transaction(async (transaction) => {
            if (changes.status === 'CONFIRMED' && serviceRequest.type !== 'CONSULTATION') {
                changes.confirmedAt = new Date();
            }

            await serviceRequest.update(changes, { transaction });

            if (newAssignee) {
                await Notification.create({
                    userId: newAssignee,
                    type: 'SERVICE_REQUEST_ASSIGNED',
                    title: 'Service request assigned to you',
                    message: `Request ${serviceRequest.reference} has been assigned to you.`,
                    resourceType: 'service_request',
                    resourceId: serviceRequest.id,
                }, { transaction });
            }

            if (changes.status && changes.status !== previousStatus) {
                await ServiceRequestStatusHistory.create({
                    serviceRequestId: serviceRequest.id,
                    changedBy: req.user.id,
                    previousStatus,
                    newStatus: changes.status,
                    note: note || null,
                }, { transaction });
            }

            if (note) {
                await ServiceRequestNote.create({
                    serviceRequestId: serviceRequest.id,
                    authorId: req.user.id,
                    content: note,
                }, { transaction });
            }
        });

        const statusChanged = changes.status && changes.status !== previousStatus;
        const paidNow = changes.isPaid === true && !wasPaid;
        const emailResults = [];
        if ((statusChanged || paidNow) && serviceRequest.customerId) {
            const customer = await Customer.findByPk(serviceRequest.customerId);
            if (customer && statusChanged) {
                const email = await sendStatusUpdate({
                    to: customer.email,
                    firstName: customer.firstName,
                    reference: serviceRequest.reference,
                    status: serviceRequest.status,
                    type: serviceRequest.type,
                });
                emailResults.push(email.sent);
            }
            if (customer && paidNow) {
                const email = await sendReceiptTicketConfirmation({
                    to: customer.email,
                    firstName: customer.firstName,
                    reference: serviceRequest.reference,
                    type: serviceRequest.type,
                    externalReference: serviceRequest.externalReference,
                });
                emailResults.push(email.sent);
            }
        }

        return res.status(200).json({ data: serviceRequest, ...(emailResults.length ? { emailSent: emailResults.every(Boolean) } : {}) });
    } catch (error) {
        return next(error);
    }
}
