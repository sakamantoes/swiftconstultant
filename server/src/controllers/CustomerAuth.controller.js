import { Op, UniqueConstraintError } from 'sequelize';
import { Customer } from '../models/customers.models.js';
import { createPasswordResetToken, hashPassword, hashPasswordResetToken, verifyPassword } from '../utils/password.js';
import { signCustomerAccessToken, signRefreshToken, verifyRefreshToken } from '../utils/jwt.js';
import { customerAccountUrl, trySendEmail } from '../services/email.service.js';

const resetLifetimeMs = 30 * 60 * 1000;
const refreshCookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    path: '/api/v1/customer-auth',
    maxAge: 14 * 24 * 60 * 60 * 1000,
};

function setCustomerSession(res, customerId) {
    res.cookie('swiftlux_customer_refresh', signRefreshToken(customerId, true), refreshCookieOptions);
    return signCustomerAccessToken(customerId);
}

function publicCustomer(customer) {
    return {
        id: customer.id,
        firstName: customer.firstName,
        lastName: customer.lastName,
        email: customer.email,
        phone: customer.phone,
    };
}

export async function registerCustomer(req, res, next) {
    try {
        const { password, ...details } = req.validated.body;
        const customer = await Customer.unscoped().findOne({ where: { email: details.email } });
        if (customer?.passwordHash) {
            return res.status(409).json({ message: 'An account already exists for this email. Please sign in.' });
        }

        const passwordHash = await hashPassword(password);
        let account;

        if (customer) {
            await customer.update({
                ...details,
                passwordHash,
            });
            account = customer;
        } else {
            account = await Customer.create({
                ...details,
                passwordHash,
            });
        }

        return res.status(201).json({
            message: 'Your account is ready.',
            accessToken: setCustomerSession(res, account.id),
            tokenType: 'Bearer',
            customer: publicCustomer(account),
        });
    } catch (error) {
        if (error instanceof UniqueConstraintError) {
            return res.status(409).json({ message: 'An account already exists for this email. Please sign in.' });
        }
        return next(error);
    }
}

export async function verifyCustomerEmail(req, res, next) {
    try {
        const customer = await Customer.unscoped().findOne({
            where: {
                emailVerificationTokenHash: hashPasswordResetToken(req.validated.body.token),
                emailVerificationExpiresAt: { [Op.gt]: new Date() },
            },
        });
        if (!customer) {
            return res.status(400).json({ message: 'This verification link is invalid or has expired.' });
        }

        await customer.update({
            emailVerifiedAt: new Date(),
            emailVerificationTokenHash: null,
            emailVerificationExpiresAt: null,
        });
        return res.status(200).json({ message: 'Email verified. You can now sign in.' });
    } catch (error) {
        return next(error);
    }
}

export async function loginCustomer(req, res, next) {
    try {
        const { email, password } = req.validated.body;
        const customer = await Customer.unscoped().findOne({
            where: { email },
            attributes: ['id', 'firstName', 'lastName', 'email', 'phone', 'passwordHash'],
        });
        if (!customer || !customer.passwordHash || !(await verifyPassword(password, customer.passwordHash))) {
            return res.status(401).json({ message: 'Invalid email or password.' });
        }
        return res.status(200).json({
            accessToken: setCustomerSession(res, customer.id),
            tokenType: 'Bearer',
            customer: publicCustomer(customer),
        });
    } catch (error) {
        return next(error);
    }
}

export async function refreshCustomerSession(req, res) {
    try {
        const { userId } = verifyRefreshToken(req.cookies?.swiftlux_customer_refresh, true);
        const customer = await Customer.findByPk(userId);
        if (!customer) {
            res.clearCookie('swiftlux_customer_refresh', refreshCookieOptions);
            return res.status(401).json({ message: 'Customer session has expired. Sign in again.' });
        }
        return res.status(200).json({ accessToken: signCustomerAccessToken(customer.id), tokenType: 'Bearer' });
    } catch {
        res.clearCookie('swiftlux_customer_refresh', refreshCookieOptions);
        return res.status(401).json({ message: 'Customer session has expired. Sign in again.' });
    }
}

export function logoutCustomer(req, res) {
    res.clearCookie('swiftlux_customer_refresh', refreshCookieOptions);
    return res.status(204).end();
}

export async function requestCustomerPasswordReset(req, res, next) {
    try {
        const customer = await Customer.unscoped().findOne({
            where: { email: req.validated.body.email, passwordHash: { [Op.not]: null } },
        });
        if (customer) {
            const { token, tokenHash } = createPasswordResetToken();
            await customer.update({
                passwordResetTokenHash: tokenHash,
                passwordResetExpiresAt: new Date(Date.now() + resetLifetimeMs),
            });
            const link = customerAccountUrl('/account/reset', token);
            await trySendEmail({
                to: customer.email,
                subject: 'Reset your SwiftLux password',
                text: `Hello ${customer.firstName},\n\nReset your password using this link: ${link}\n\nThe link expires in 30 minutes. If you did not request this, you can ignore this email.`,
            });
        }
        return res.status(200).json({
            message: 'If an account exists for that email, password reset instructions will be sent.',
        });
    } catch (error) {
        return next(error);
    }
}

export async function resetCustomerPassword(req, res, next) {
    try {
        const customer = await Customer.unscoped().findOne({
            where: {
                passwordResetTokenHash: hashPasswordResetToken(req.validated.body.token),
                passwordResetExpiresAt: { [Op.gt]: new Date() },
            },
        });
        if (!customer) {
            return res.status(400).json({ message: 'This password reset link is invalid or has expired.' });
        }

        await customer.update({
            passwordHash: await hashPassword(req.validated.body.password),
            passwordResetTokenHash: null,
            passwordResetExpiresAt: null,
        });
        return res.status(200).json({ message: 'Password updated. You can now sign in.' });
    } catch (error) {
        return next(error);
    }
}
