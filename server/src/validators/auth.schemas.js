import { z } from 'zod';
import { STAFF_ROLES } from '../constants/roles.js';

const passwordSchema = z.string()
    .min(6, 'Password must be at least 6 characters.')
    .max(72, 'Password must not exceed 72 characters.')
    .refine((password) => Buffer.byteLength(password, 'utf8') <= 72, {
        message: 'Password must not exceed 72 UTF-8 bytes.',
    });

const loginPasswordSchema = z.string()
    .min(1, 'Password is required.')
    .max(72, 'Password must not exceed 72 characters.')
    .refine((password) => Buffer.byteLength(password, 'utf8') <= 72, {
        message: 'Password must not exceed 72 UTF-8 bytes.',
    });

const emailSchema = z.string()
    .trim()
    .email('Enter a valid email address.')
    .max(254)
    .transform((email) => email.toLowerCase());

export const registerSchema = z.object({
    firstName: z.string().trim().min(1).max(80),
    lastName: z.string().trim().min(1).max(80),
    email: emailSchema,
    phone: z.string().trim().max(32).nullable().optional(),
    password: passwordSchema,
}).strict();

export const loginSchema = z.object({
    email: emailSchema,
    password: loginPasswordSchema,
}).strict();

export const forgotPasswordSchema = z.object({
    email: emailSchema,
}).strict();

export const resetPasswordSchema = z.object({
    token: z.string().regex(/^[a-f0-9]{64}$/i, 'Reset token is invalid.'),
    password: passwordSchema,
}).strict();

export const staffCreateSchema = registerSchema.extend({
    role: z.enum(STAFF_ROLES).default('CUSTOMER_SUPPORT'),
    specialties: z.array(z.string().trim().min(1).max(80)).max(20).default([]),
});

export const staffSelfRegisterSchema = registerSchema.extend({
    role: z.enum(['CONSULTANT', 'CUSTOMER_SUPPORT', 'RESERVATION_OFFICER', 'FINANCE_OFFICER', 'CONTENT_MANAGER']).default('CUSTOMER_SUPPORT'),
    specialties: z.array(z.string().trim().min(1).max(80)).max(20).default([]),
});

export const staffUpdateSchema = z.object({
    firstName: z.string().trim().min(1).max(80).optional(),
    lastName: z.string().trim().min(1).max(80).optional(),
    email: emailSchema.optional(),
    phone: z.string().trim().max(32).nullable().optional(),
    role: z.enum(STAFF_ROLES).optional(),
    specialties: z.array(z.string().trim().min(1).max(80)).max(20).optional(),
    isActive: z.boolean().optional(),
}).strict().refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one staff field to update.',
});

export const staffIdSchema = z.object({
    id: z.string().uuid('Staff ID must be a valid UUID.'),
}).strict();

export const staffListQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    search: z.string().trim().min(1).max(150).optional(),
    role: z.enum(STAFF_ROLES).optional(),
    isActive: z.enum(['true', 'false']).transform((value) => value === 'true').optional(),
}).strict();
