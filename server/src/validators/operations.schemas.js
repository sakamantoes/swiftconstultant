import { z } from 'zod';

const pagination = {
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
};
const jsonValue = z.union([
    z.record(z.string(), z.unknown()),
    z.array(z.unknown()),
    z.string().max(10000),
    z.number(),
    z.boolean(),
]);

export const settingCreateSchema = z.object({
    key: z.string().trim().min(2).max(120).regex(/^[a-z][a-z0-9_.-]*$/),
    value: jsonValue,
    isPublic: z.boolean().default(false),
    description: z.string().trim().max(300).nullable().optional(),
}).strict();

export const notificationCreateSchema = z.object({
    userId: z.string().uuid(),
    type: z.string().trim().min(1).max(80),
    title: z.string().trim().min(1).max(180),
    message: z.string().trim().min(1).max(1000),
    resourceType: z.string().trim().max(80).nullable().optional(),
    resourceId: z.string().uuid().nullable().optional(),
}).strict();

export const notificationsQuerySchema = z.object({
    ...pagination,
    unreadOnly: z.enum(['true', 'false']).default('false').transform((value) => value === 'true'),
}).strict();

export const operationIdSchema = z.object({ id: z.string().uuid() }).strict();
export const auditQuerySchema = z.object({
    ...pagination,
    actorId: z.string().uuid().optional(),
    resourceType: z.string().trim().min(1).max(120).optional(),
}).strict();
export const reportDateQuerySchema = z.object({
    from: z.coerce.date().optional(),
    to: z.coerce.date().optional(),
}).strict().refine((value) => !value.from || !value.to || value.to >= value.from, {
    path: ['to'],
    message: 'End date must be on or after start date.',
});
