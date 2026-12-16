import { z } from 'zod';

const emailSchema = z.string()
    .trim()
    .email('Enter a valid email address.')
    .max(254)
    .transform((email) => email.toLowerCase());

const passwordSchema = z.string()
    .min(10, 'Password must be at least 10 characters.')
    .max(72, 'Password must not exceed 72 characters.')
    .refine((password) => Buffer.byteLength(password, 'utf8') <= 72, {
        message: 'Password must not exceed 72 UTF-8 bytes.',
    });

export const customerRegisterSchema = z.object({
    firstName: z.string().trim().min(1).max(80),
    lastName: z.string().trim().min(1).max(80),
    email: emailSchema,
    phone: z.string().trim().min(3).max(32).nullable().optional(),
    password: passwordSchema,
}).strict();

export const customerLoginSchema = z.object({
    email: emailSchema,
    password: z.string().min(1).max(72).refine((password) => Buffer.byteLength(password, 'utf8') <= 72),
}).strict();

export const customerEmailSchema = z.object({ email: emailSchema }).strict();
export const customerTokenSchema = z.object({
    token: z.string().regex(/^[a-f0-9]{64}$/i, 'Token is invalid.'),
}).strict();
export const customerPasswordResetSchema = customerTokenSchema.extend({
    password: passwordSchema,
}).strict();

export const customerProfileUpdateSchema = z.object({
    firstName: z.string().trim().min(1).max(80).optional(),
    lastName: z.string().trim().min(1).max(80).optional(),
    phone: z.string().trim().min(3).max(32).nullable().optional(),
}).strict().refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one profile field to update.',
});

export const customerDashboardQuerySchema = z.object({
    limit: z.coerce.number().int().min(1).max(100).default(50),
}).strict();
