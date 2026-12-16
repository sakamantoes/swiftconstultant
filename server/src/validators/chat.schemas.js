import { z } from 'zod';

export const chatConversationCreateSchema = z.object({
    visitorName: z.string().trim().min(1).max(160).optional(),
    visitorEmail: z.string().trim().email().max(254).toLowerCase().optional(),
}).strict();

export const chatConversationQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    status: z.enum(['OPEN', 'CLOSED']).optional(),
}).strict();

export const chatConversationIdSchema = z.object({ id: z.string().uuid() }).strict();
export const chatAssignSchema = z.object({ assignedTo: z.string().uuid().nullable() }).strict();
