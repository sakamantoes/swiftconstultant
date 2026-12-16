import jwt from 'jsonwebtoken';
import { User } from '../models/auth.models.js';
import { STAFF_ROLES } from '../constants/roles.js';
import { verifyAccessToken } from '../utils/jwt.js';

export async function authenticate(req, res, next) {
    const authorization = req.get('authorization');
    const parts = authorization?.trim().split(/\s+/);

    if (!parts || parts.length !== 2 || parts[0].toLowerCase() !== 'bearer') {
        return res.status(401).json({ message: 'A valid Bearer token is required.' });
    }

    try {
        const { userId } = verifyAccessToken(parts[1]);
        const user = await User.findByPk(userId);

        if (!user || !user.isActive) {
            return res.status(401).json({ message: 'Invalid or expired authentication token.' });
        }

        req.user = {
            id: user.id,
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
            role: user.role,
        };

        return next();
    } catch (error) {
        if (error instanceof jwt.JsonWebTokenError) {
            return res.status(401).json({ message: 'Invalid or expired authentication token.' });
        }

        return next(error);
    }
}

export function authorizeRoles(...allowedRoles) {
    if (allowedRoles.length === 0 || allowedRoles.some((role) => !STAFF_ROLES.includes(role))) {
        throw new TypeError('authorizeRoles requires one or more valid staff roles.');
    }

    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ message: 'Authentication is required.' });
        }

        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({ message: 'You do not have permission to access this resource.' });
        }

        return next();
    };
}
