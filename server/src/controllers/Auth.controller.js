import { User } from '../models/auth.models.js';
import { hashPassword, verifyPassword } from '../utils/password.js';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../utils/jwt.js';

const refreshCookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    path: '/api/v1/auth',
    maxAge: 14 * 24 * 60 * 60 * 1000,
};

export async function login(req, res, next) {
    try {
        const { email, password } = req.validated.body;
        const user = await User.findOne({
            where: { email },
            attributes: ['id', 'firstName', 'lastName', 'email', 'passwordHash', 'isActive', 'role'],
        });

        if (!user) {
            await hashPassword(password);
            return res.status(401).json({ message: 'Invalid email or password.' });
        }

        const passwordMatches = await verifyPassword(password, user.passwordHash);

        if (!passwordMatches || !user.isActive) {
            return res.status(401).json({ message: 'Invalid email or password.' });
        }

        const accessToken = signAccessToken(user.id);
        res.cookie('swiftlux_staff_refresh', signRefreshToken(user.id), refreshCookieOptions);
        await user.update({ lastLoginAt: new Date() });

        return res.status(200).json({
            message: 'Login successful.',
            accessToken,
            tokenType: 'Bearer',
            user: {
                id: user.id,
                firstName: user.firstName,
                lastName: user.lastName,
                email: user.email,
                role: user.role,
            },
        });
    } catch (error) {
        return next(error);
    }
}

export async function refreshStaffSession(req, res, next) {
    try {
        const { userId } = verifyRefreshToken(req.cookies?.swiftlux_staff_refresh);
        const user = await User.findByPk(userId, { attributes: ['id', 'isActive'] });
        if (!user?.isActive) {
            res.clearCookie('swiftlux_staff_refresh', refreshCookieOptions);
            return res.status(401).json({ message: 'Staff session has expired. Sign in again.' });
        }
        return res.status(200).json({ accessToken: signAccessToken(user.id), tokenType: 'Bearer' });
    } catch {
        res.clearCookie('swiftlux_staff_refresh', refreshCookieOptions);
        return res.status(401).json({ message: 'Staff session has expired. Sign in again.' });
    }
}

export function logoutStaff(req, res) {
    res.clearCookie('swiftlux_staff_refresh', refreshCookieOptions);
    return res.status(204).end();
}
