import jwt from 'jsonwebtoken';
import { Customer } from '../models/customers.models.js';
import { verifyCustomerAccessToken } from '../utils/jwt.js';

export async function authenticateCustomer(req, res, next) {
    const authorization = req.get('authorization');
    const parts = authorization?.trim().split(/\s+/);

    if (!parts || parts.length !== 2 || parts[0].toLowerCase() !== 'bearer') {
        return res.status(401).json({ message: 'A valid customer Bearer token is required.' });
    }

    try {
        const { userId } = verifyCustomerAccessToken(parts[1]);
        const customer = await Customer.findByPk(userId);
        if (!customer) {
            return res.status(401).json({ message: 'Invalid or expired customer session.' });
        }

        req.customer = customer;
        return next();
    } catch (error) {
        if (error instanceof jwt.JsonWebTokenError) {
            return res.status(401).json({ message: 'Invalid or expired customer session.' });
        }
        return next(error);
    }
}

export async function optionallyAuthenticateCustomer(req, res, next) {
    const authorization = req.get('authorization');
    if (!authorization) return next();
    return authenticateCustomer(req, res, next);
}
