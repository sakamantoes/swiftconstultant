import { Op, UniqueConstraintError } from 'sequelize';
import { User } from '../models/auth.models.js';
import { Notification } from '../models/operations.models.js';
import { hashPassword } from '../utils/password.js';

const publicAttributes = [
    'id',
    'firstName',
    'lastName',
    'email',
    'phone',
    'role',
    'specialties',
    'isActive',
    'lastLoginAt',
    'createdAt',
    'updatedAt',
];

export async function listStaff(req, res, next) {
    try {
        const { page, limit, search, role, isActive } = req.validated.query;
        const where = {};
        if (role) where.role = role;
        if (isActive !== undefined) where.isActive = isActive;
        if (search) {
            where[Op.or] = [
                { firstName: { [Op.like]: `%${search}%` } },
                { lastName: { [Op.like]: `%${search}%` } },
                { email: { [Op.like]: `%${search}%` } },
            ];
        }

        const { count, rows } = await User.findAndCountAll({
            where,
            attributes: publicAttributes,
            limit,
            offset: (page - 1) * limit,
            order: [['createdAt', 'DESC']],
        });

        return res.status(200).json({
            data: rows,
            pagination: {
                page,
                limit,
                totalItems: count,
                totalPages: Math.ceil(count / limit),
            },
        });
    } catch (error) {
        return next(error);
    }
}

export async function getStaff(req, res, next) {
    try {
        const staff = await User.findByPk(req.validated.params.id, { attributes: publicAttributes });
        if (!staff) {
            return res.status(404).json({ message: 'Staff account not found.' });
        }

        return res.status(200).json({ data: staff });
    } catch (error) {
        return next(error);
    }
}

export async function createStaff(req, res, next) {
    try {
        const { password, ...details } = req.validated.body;
        const staff = await User.create({
            ...details,
            passwordHash: await hashPassword(password),
            passwordChangedAt: new Date(),
        });

        return res.status(201).json({ data: staff });
    } catch (error) {
        if (error instanceof UniqueConstraintError) {
            return res.status(409).json({ message: 'A staff account with this email already exists.' });
        }
        return next(error);
    }
}

export async function registerStaffRequest(req, res, next) {
    try {
        const { password, ...details } = req.validated.body;
        const staff = await User.create({
            ...details,
            passwordHash: await hashPassword(password),
            isActive: false,
            passwordChangedAt: new Date(),
        });
        const approvers = await User.findAll({ where: { role: 'SUPER_ADMIN', isActive: true }, attributes: ['id'] });
        if (approvers.length) {
            await Notification.bulkCreate(approvers.map(({ id }) => ({
                userId: id,
                type: 'STAFF_APPROVAL_REQUEST',
                title: 'Staff registration needs review',
                message: `${staff.firstName} ${staff.lastName} requested a ${staff.role.replaceAll('_', ' ').toLowerCase()} account.`,
                resourceType: 'staff',
                resourceId: staff.id,
            })));
        }
        return res.status(201).json({ message: 'Your staff application has been submitted for admin approval.' });
    } catch (error) {
        if (error instanceof UniqueConstraintError) {
            return res.status(409).json({ message: 'An account already exists for this email.' });
        }
        return next(error);
    }
}

export async function updateStaff(req, res, next) {
    try {
        const staff = await User.findByPk(req.validated.params.id);
        if (!staff) {
            return res.status(404).json({ message: 'Staff account not found.' });
        }

        const updates = req.validated.body;
        if (staff.id === req.user.id && updates.isActive === false) {
            return res.status(400).json({ message: 'You cannot deactivate your own account.' });
        }

        const removingActiveSuperAdmin = staff.role === 'SUPER_ADMIN'
            && staff.isActive
            && ((updates.role && updates.role !== 'SUPER_ADMIN') || updates.isActive === false);
        if (removingActiveSuperAdmin && await User.count({
            where: { role: 'SUPER_ADMIN', isActive: true },
        }) <= 1) {
            return res.status(409).json({
                message: 'At least one active Super Admin account must remain.',
            });
        }

        await staff.update(updates);
        return res.status(200).json({ data: staff });
    } catch (error) {
        if (error instanceof UniqueConstraintError) {
            return res.status(409).json({ message: 'A staff account with this email already exists.' });
        }
        return next(error);
    }
}
