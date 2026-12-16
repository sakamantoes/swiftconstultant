import jwt from 'jsonwebtoken';
import { envConfig } from '../config/constant.js';

const JWT_ISSUER = 'swiflux-api';
const STAFF_JWT_AUDIENCE = 'swiflux-admin';
const CUSTOMER_JWT_AUDIENCE = 'swiflux-customer';
const STAFF_REFRESH_AUDIENCE = 'swiflux-admin-refresh';
const CUSTOMER_REFRESH_AUDIENCE = 'swiflux-customer-refresh';

function getJwtSecret() {
    if (typeof envConfig.JWT_SECRET !== 'string' || Buffer.byteLength(envConfig.JWT_SECRET, 'utf8') < 32) {
        throw new Error('JWT_SECRET must be configured with at least 32 bytes.');
    }

    return envConfig.JWT_SECRET;
}

export function signAccessToken(userId) {
    if (typeof userId !== 'string' || userId.length === 0) {
        throw new TypeError('A user ID is required to sign an access token.');
    }

    return jwt.sign(
        { sub: userId },
        getJwtSecret(),
        {
            expiresIn: envConfig.JWT_ACCESS_TTL,
            issuer: JWT_ISSUER,
            audience: STAFF_JWT_AUDIENCE,
        },
    );
}

function verifyToken(token, audience) {
    if (typeof token !== 'string' || token.length === 0) {
        throw new TypeError('A token is required for verification.');
    }

    const payload = jwt.verify(token, getJwtSecret(), {
        issuer: JWT_ISSUER,
        audience,
    });

    if (typeof payload === 'string' || typeof payload.sub !== 'string' || payload.sub.length === 0) {
        throw new jwt.JsonWebTokenError('Token subject is invalid.');
    }

    return { userId: payload.sub };
}

export function verifyAccessToken(token) {
    return verifyToken(token, STAFF_JWT_AUDIENCE);
}

export function signCustomerAccessToken(customerId) {
    if (typeof customerId !== 'string' || customerId.length === 0) {
        throw new TypeError('A customer ID is required to sign an access token.');
    }

    return jwt.sign(
        { sub: customerId },
        getJwtSecret(),
        {
            expiresIn: envConfig.JWT_ACCESS_TTL,
            issuer: JWT_ISSUER,
            audience: CUSTOMER_JWT_AUDIENCE,
        },
    );
}

export function verifyCustomerAccessToken(token) {
    return verifyToken(token, CUSTOMER_JWT_AUDIENCE);
}

export function signRefreshToken(userId, customer = false) {
    if (typeof userId !== 'string' || userId.length === 0) {
        throw new TypeError('An account ID is required to sign a refresh token.');
    }
    return jwt.sign({ sub: userId, tokenUse: 'refresh' }, getJwtSecret(), {
        expiresIn: '14d',
        issuer: JWT_ISSUER,
        audience: customer ? CUSTOMER_REFRESH_AUDIENCE : STAFF_REFRESH_AUDIENCE,
    });
}

export function verifyRefreshToken(token, customer = false) {
    const verified = verifyToken(token, customer ? CUSTOMER_REFRESH_AUDIENCE : STAFF_REFRESH_AUDIENCE);
    const payload = jwt.verify(token, getJwtSecret(), {
        issuer: JWT_ISSUER,
        audience: customer ? CUSTOMER_REFRESH_AUDIENCE : STAFF_REFRESH_AUDIENCE,
    });
    if (payload.tokenUse !== 'refresh') {
        throw new jwt.JsonWebTokenError('Token use is invalid.');
    }
    return verified;
}
