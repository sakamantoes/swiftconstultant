import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const environment = process.env.NODE_ENV || 'development';
const envFile = environment === 'production' ? '.env' : '.env.development';

dotenv.config({ path: path.resolve(__dirname, '..', '..', envFile) });

const isProduction = environment === 'production';
const envConfig = {
    PORT: Number(process.env.PORT) || 3000,
    NODE_ENV: environment,
    DB_HOST: process.env.DB_HOST || (isProduction ? undefined : '127.0.0.1'),
    DB_USER: process.env.DB_USER || (isProduction ? undefined : 'root'),
    DB_PASSWORD: process.env.DB_PASSWORD || (isProduction ? undefined : ''),
    DB_NAME: process.env.DB_NAME || (isProduction ? undefined : 'travelswift'),
    JWT_SECRET: process.env.JWT_SECRET,
    JWT_ACCESS_TTL: process.env.JWT_ACCESS_TTL || '15m',
    APP_BASE_URL: process.env.APP_BASE_URL || 'http://localhost:5173',
    CORS_ORIGINS: (process.env.CORS_ORIGINS || '')
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean),
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    EMAIL_FROM: process.env.EMAIL_FROM,
    SMTP_HOST: process.env.SMTP_HOST,
    SMTP_PORT: Number(process.env.SMTP_PORT) || 587,
    SMTP_USER: process.env.SMTP_USER,
    SMTP_PASSWORD: process.env.SMTP_PASSWORD,
    MAIL_FROM: process.env.MAIL_FROM || process.env.EMAIL_FROM,
};

if (isProduction) {
    const missingConfig = ['DB_HOST', 'DB_USER', 'DB_PASSWORD', 'DB_NAME', 'APP_BASE_URL']
        .filter((key) => !process.env[key]);
    if (!process.env.JWT_SECRET) {
        missingConfig.push('JWT_SECRET');
    }
    if (envConfig.CORS_ORIGINS.length === 0) {
        missingConfig.push('CORS_ORIGINS');
    }

    if (missingConfig.length > 0) {
        throw new Error(`Missing production environment configuration: ${missingConfig.join(', ')}`);
    }
}

if (envConfig.JWT_SECRET && Buffer.byteLength(envConfig.JWT_SECRET, 'utf8') < 32) {
    throw new Error('JWT_SECRET must be at least 32 bytes long.');
}

export { envConfig };
