import { Op, UniqueConstraintError } from 'sequelize';
import { Customer } from '../models/customers.models.js';

export async function listCustomers(req, res, next) {
    try {
        const { page, limit, search } = req.validated.query;
        const where = search
            ? {
                [Op.or]: [
                    { firstName: { [Op.like]: `%${search}%` } },
                    { lastName: { [Op.like]: `%${search}%` } },
                    { email: { [Op.like]: `%${search}%` } },
                    { phone: { [Op.like]: `%${search}%` } },
                ],
            }
            : undefined;

        const { count, rows } = await Customer.findAndCountAll({
            where,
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

export async function getCustomer(req, res, next) {
    try {
        const customer = await Customer.findByPk(req.validated.params.id);

        if (!customer) {
            return res.status(404).json({ message: 'Customer not found.' });
        }

        return res.status(200).json({ data: customer });
    } catch (error) {
        return next(error);
    }
}

export async function updateCustomer(req, res, next) {
    try {
        const customer = await Customer.findByPk(req.validated.params.id);

        if (!customer) {
            return res.status(404).json({ message: 'Customer not found.' });
        }

        await customer.update(req.validated.body);
        return res.status(200).json({ data: customer });
    } catch (error) {
        if (error instanceof UniqueConstraintError) {
            return res.status(409).json({ message: 'A customer with this email already exists.' });
        }

        return next(error);
    }
}
