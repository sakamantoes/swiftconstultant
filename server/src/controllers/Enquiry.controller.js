import { Op, UniqueConstraintError } from 'sequelize';
import { randomUUID } from 'node:crypto';
import { sequelize } from '../config/db.js';
import { User } from '../models/auth.models.js';
import { Customer } from '../models/customers.models.js';
import { Enquiry, EnquiryNote } from '../models/enquiries.models.js';
import { Notification } from '../models/operations.models.js';
import { findOrCreateCustomer } from '../services/customer.service.js';
import { sendRequestReceipt, sendStatusUpdate } from '../services/email.service.js';
import { findServiceSpecialist, notifyOperations } from '../services/operations-notification.service.js';

function createReference(prefix) {
    return `${prefix}-${new Date().getFullYear()}-${randomUUID().replace(/-/g, '').slice(0, 12).toUpperCase()}`;
}

function pagination(page, limit, count) {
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

export async function createEnquiry(req, res, next) {
    try {
        const { firstName, lastName, email, phone, ...enquiryData } = req.validated.body;
        const { customer } = await findOrCreateCustomer({ firstName, lastName, email, phone });
        const specialist = await findServiceSpecialist(enquiryData.category);
        const enquiry = await Enquiry.create({
            customerId: customer.id,
            reference: createReference('ENQ'),
            ...(specialist ? { assignedTo: specialist.id, status: 'ASSIGNED' } : {}),
            ...enquiryData,
        });
        await notifyOperations({
            type: 'NEW_ENQUIRY',
            title: 'New customer enquiry',
            message: `Enquiry ${enquiry.reference} is ready for review.`,
            resourceType: 'enquiry',
            resourceId: enquiry.id,
            specialty: enquiry.category,
        });
        const emailDelivery = await sendRequestReceipt({
            to: customer.email,
            firstName: customer.firstName,
            reference: enquiry.reference,
            type: 'enquiry',
        });

        return res.status(201).json({
            message: 'Your enquiry has been received.',
            data: { reference: enquiry.reference, status: enquiry.status, emailSent: emailDelivery.sent },
        });
    } catch (error) {
        return next(error);
    }
}

export async function listEnquiries(req, res, next) {
    try {
        const { page, limit, status, category, search } = req.validated.query;
        const conditions = {};
        if (status) conditions.status = status;
        if (category) conditions.category = category;
        if (search) {
            conditions[Op.or] = [
                { reference: { [Op.like]: `%${search}%` } },
                { subject: { [Op.like]: `%${search}%` } },
                { message: { [Op.like]: `%${search}%` } },
            ];
        }

        const { count, rows } = await Enquiry.findAndCountAll({
            where: conditions,
            include: [
                { model: Customer, as: 'customer' },
                { model: User, as: 'assignee', attributes: ['id', 'firstName', 'lastName', 'email', 'role'] },
            ],
            limit,
            offset: (page - 1) * limit,
            order: [['createdAt', 'DESC']],
            distinct: true,
        });

        return res.status(200).json({ data: rows, pagination: pagination(page, limit, count) });
    } catch (error) {
        return next(error);
    }
}

export async function getEnquiry(req, res, next) {
    try {
        const enquiry = await Enquiry.findByPk(req.validated.params.id, {
            include: [
                { model: Customer, as: 'customer' },
                { model: User, as: 'assignee', attributes: ['id', 'firstName', 'lastName', 'email', 'role'] },
                {
                    model: EnquiryNote,
                    as: 'notes',
                    include: [{ model: User, as: 'author', attributes: ['id', 'firstName', 'lastName'] }],
                },
            ],
        });

        if (!enquiry) {
            return res.status(404).json({ message: 'Enquiry not found.' });
        }

        return res.status(200).json({ data: enquiry });
    } catch (error) {
        return next(error);
    }
}

export async function updateEnquiry(req, res, next) {
    try {
        const enquiry = await Enquiry.findByPk(req.validated.params.id);
        if (!enquiry) {
            return res.status(404).json({ message: 'Enquiry not found.' });
        }

        const { note, ...changes } = req.validated.body;
        if (Object.hasOwn(changes, 'assignedTo') && !(await validateAssignee(changes.assignedTo, res))) {
            return;
        }

        const previousStatus = enquiry.status;
        const newAssignee = changes.assignedTo && changes.assignedTo !== enquiry.assignedTo
            ? changes.assignedTo
            : null;
        await sequelize.transaction(async (transaction) => {
            await enquiry.update(changes, { transaction });
            if (newAssignee) {
                await Notification.create({
                    userId: newAssignee,
                    type: 'ENQUIRY_ASSIGNED',
                    title: 'Enquiry assigned to you',
                    message: `Enquiry ${enquiry.reference} has been assigned to you.`,
                    resourceType: 'enquiry',
                    resourceId: enquiry.id,
                }, { transaction });
            }
            if (note) {
                await EnquiryNote.create({
                    enquiryId: enquiry.id,
                    authorId: req.user.id,
                    content: note,
                }, { transaction });
            }
        });

        const statusChanged = changes.status && changes.status !== previousStatus;
        let emailSent;
        if (statusChanged && enquiry.customerId) {
            const customer = await Customer.findByPk(enquiry.customerId);
            if (customer) {
                const email = await sendStatusUpdate({
                    to: customer.email,
                    firstName: customer.firstName,
                    reference: enquiry.reference,
                    status: enquiry.status,
                    type: 'ENQUIRY',
                });
                emailSent = email.sent;
            }
        }

        return res.status(200).json({ data: enquiry, ...(emailSent === undefined ? {} : { emailSent }) });
    } catch (error) {
        if (error instanceof UniqueConstraintError) {
            return res.status(409).json({ message: 'Enquiry update conflicts with an existing record.' });
        }
        return next(error);
    }
}
