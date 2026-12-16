import { Op } from 'sequelize';
import { User } from '../models/auth.models.js';
import { Customer } from '../models/customers.models.js';
import { Enquiry } from '../models/enquiries.models.js';
import { ServiceRequest } from '../models/reservations.models.js';
import { AuditLog, Notification, SystemSetting } from '../models/operations.models.js';

function pagination(page, limit, count) {
    return { page, limit, totalItems: count, totalPages: Math.ceil(count / limit) };
}

export async function listPublicSettings(req, res, next) {
    try {
        const settings = await SystemSetting.findAll({
            where: { isPublic: true },
            attributes: ['key', 'value'],
            order: [['key', 'ASC']],
        });
        return res.status(200).json({ data: settings });
    } catch (error) {
        return next(error);
    }
}

export async function listSettings(req, res, next) {
    try {
        const settings = await SystemSetting.findAll({ order: [['key', 'ASC']] });
        return res.status(200).json({ data: settings });
    } catch (error) {
        return next(error);
    }
}

export async function upsertSetting(req, res, next) {
    try {
        const { key, ...values } = req.validated.body;
        const [setting, created] = await SystemSetting.findOrCreate({
            where: { key },
            defaults: values,
        });
        if (!created) {
            await setting.update(values);
        }
        return res.status(created ? 201 : 200).json({ data: setting });
    } catch (error) {
        return next(error);
    }
}

export async function listNotifications(req, res, next) {
    try {
        const { page, limit, unreadOnly } = req.validated.query;
        const where = { userId: req.user.id };
        if (unreadOnly) where.readAt = null;
        const { count, rows } = await Notification.findAndCountAll({
            where,
            limit,
            offset: (page - 1) * limit,
            order: [['createdAt', 'DESC']],
        });
        return res.status(200).json({
            data: rows,
            pagination: pagination(page, limit, count),
        });
    } catch (error) {
        return next(error);
    }
}

export async function createNotification(req, res, next) {
    try {
        const recipient = await User.findByPk(req.validated.body.userId, {
            attributes: ['id', 'isActive'],
        });
        if (!recipient || !recipient.isActive) {
            return res.status(400).json({ message: 'Select an active staff member.' });
        }
        const notification = await Notification.create(req.validated.body);
        return res.status(201).json({ data: notification });
    } catch (error) {
        return next(error);
    }
}

export async function markNotificationRead(req, res, next) {
    try {
        const notification = await Notification.findOne({
            where: { id: req.validated.params.id, userId: req.user.id },
        });
        if (!notification) {
            return res.status(404).json({ message: 'Notification not found.' });
        }
        if (!notification.readAt) {
            await notification.update({ readAt: new Date() });
        }
        return res.status(200).json({ data: notification });
    } catch (error) {
        return next(error);
    }
}

export async function markAllNotificationsRead(req, res, next) {
    try {
        const [updatedCount] = await Notification.update(
            { readAt: new Date() },
            { where: { userId: req.user.id, readAt: null } },
        );
        return res.status(200).json({ data: { updatedCount } });
    } catch (error) {
        return next(error);
    }
}

export async function listAuditLogs(req, res, next) {
    try {
        const { page, limit, actorId, resourceType } = req.validated.query;
        const where = {};
        if (actorId) where.actorId = actorId;
        if (resourceType) where.resourceType = resourceType;
        const { count, rows } = await AuditLog.findAndCountAll({
            where,
            include: [{ model: User, as: 'actor', attributes: ['id', 'firstName', 'lastName', 'email'], required: false }],
            limit,
            offset: (page - 1) * limit,
            order: [['createdAt', 'DESC']],
            distinct: true,
        });
        return res.status(200).json({
            data: rows,
            pagination: pagination(page, limit, count),
        });
    } catch (error) {
        return next(error);
    }
}

export async function getDashboard(req, res, next) {
    try {
        const [
            customerCount,
            activeStaffCount,
            newEnquiryCount,
            openRequestCount,
            requestCount,
            recentRequests,
            requestsByStatus,
        ] = await Promise.all([
            Customer.count(),
            User.count({ where: { isActive: true } }),
            Enquiry.count({ where: { status: 'NEW' } }),
            ServiceRequest.count({
                where: { status: { [Op.notIn]: ['COMPLETED', 'CANCELLED', 'REJECTED', 'RESOLVED', 'CLOSED'] } },
            }),
            ServiceRequest.count(),
            ServiceRequest.findAll({
                attributes: ['id', 'reference', 'type', 'status', 'createdAt'],
                limit: 10,
                order: [['createdAt', 'DESC']],
            }),
            ServiceRequest.findAll({
                attributes: ['status', [ServiceRequest.sequelize.fn('COUNT', ServiceRequest.sequelize.col('id')), 'count']],
                group: ['status'],
                raw: true,
            }),
        ]);
        return res.status(200).json({
            data: {
                customers: customerCount,
                activeStaff: activeStaffCount,
                newEnquiries: newEnquiryCount,
                openRequests: openRequestCount,
                totalRequests: requestCount,
                requestsByStatus,
                recentRequests,
            },
        });
    } catch (error) {
        return next(error);
    }
}

export async function getRequestReport(req, res, next) {
    try {
        const { from, to } = req.validated.query;
        const where = {};
        if (from || to) {
            where.createdAt = {};
            if (from) where.createdAt[Op.gte] = from;
            if (to) where.createdAt[Op.lte] = to;
        }
        const report = await ServiceRequest.findAll({
            attributes: [
                'type',
                'status',
                [ServiceRequest.sequelize.fn('COUNT', ServiceRequest.sequelize.col('id')), 'count'],
            ],
            where,
            group: ['type', 'status'],
            raw: true,
        });
        return res.status(200).json({ data: report });
    } catch (error) {
        return next(error);
    }
}
