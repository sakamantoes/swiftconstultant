import { createHash, randomBytes } from 'node:crypto';
import bcrypt from 'bcrypt';

const BCRYPT_MAX_BYTES = 72;
const BCRYPT_SALT_ROUNDS = 12;

function assertPassword(password) {
    if (typeof password !== 'string' || password.length === 0) {
        throw new TypeError('Password must be a non-empty string.');
    }

    if (Buffer.byteLength(password, 'utf8') > BCRYPT_MAX_BYTES) {
        throw new RangeError('Password must not exceed 72 UTF-8 bytes.');
    }
}

export async function hashPassword(password) {
    assertPassword(password);
    return bcrypt.hash(password, BCRYPT_SALT_ROUNDS);
}

export async function verifyPassword(password, passwordHash) {
    assertPassword(password);

    if (typeof passwordHash !== 'string' || passwordHash.length === 0) {
        throw new TypeError('Password hash must be a non-empty string.');
    }

    return bcrypt.compare(password, passwordHash);
}

export function createPasswordResetToken() {
    const token = randomBytes(32).toString('hex');
    return {
        token,
        tokenHash: hashPasswordResetToken(token),
    };
}

export function hashPasswordResetToken(token) {
    if (typeof token !== 'string' || token.length === 0) {
        throw new TypeError('Reset token must be a non-empty string.');
    }

    return createHash('sha256').update(token, 'utf8').digest('hex');
}
