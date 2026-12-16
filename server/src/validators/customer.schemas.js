import { z } from 'zod';

const emailSchema = z.string()
    .trim()
    .email('Enter a valid email address.')
    .max(254)
    .transform((email) => email.toLowerCase());

const phoneSchema = z.string()
    .trim()
    .min(3, 'Phone number must be at least 3 characters.')
    .max(32, 'Phone number must not exceed 32 characters.');

export const customerCreateSchema = z.object({
    firstName: z.string().trim().min(1).max(80),
    lastName: z.string().trim().min(1).max(80),
    email: emailSchema,
    phone: phoneSchema.nullable().optional(),
}).strict();

export const customerUpdateSchema = customerCreateSchema
    .partial()
    .refine((data) => Object.keys(data).length > 0, {
        message: 'Provide at least one customer field to update.',
    });

export const customerIdSchema = z.object({
    id: z.string().uuid('Customer ID must be a valid UUID.'),
}).strict();

export const customerListQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    search: z.string().trim().min(1).max(150).optional(),
}).strict();
