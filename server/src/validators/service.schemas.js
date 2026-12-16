import { z } from 'zod';

const slugSchema = z.string()
    .trim()
    .toLowerCase()
    .transform((slug) => slug.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''))
    .pipe(z.string().min(1).max(180).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/));

const textListSchema = z.array(z.string().trim().min(1).max(500)).max(50);
const sortOrderSchema = z.number().int().min(0).max(100000);

export const serviceCategoryCreateSchema = z.object({
    name: z.string().trim().min(1).max(120),
    slug: slugSchema.pipe(z.string().max(140)),
    description: z.string().trim().max(5000).nullable().optional(),
    sortOrder: sortOrderSchema.default(0),
}).strict();

export const serviceCategoryUpdateSchema = serviceCategoryCreateSchema
    .partial()
    .extend({
        isActive: z.boolean().optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
        message: 'Provide at least one category field to update.',
    });

export const serviceCreateSchema = z.object({
    categoryId: z.string().uuid(),
    name: z.string().trim().min(1).max(160),
    slug: slugSchema,
    shortDescription: z.string().trim().max(300).nullable().optional(),
    description: z.string().trim().min(1).max(20000),
    benefits: textListSchema.default([]),
    requirements: textListSchema.default([]),
    eligibility: z.string().trim().max(10000).nullable().optional(),
    requiredDocuments: textListSchema.default([]),
    processSteps: textListSchema.default([]),
    isPublished: z.boolean().default(false),
    isFeatured: z.boolean().default(false),
    sortOrder: sortOrderSchema.default(0),
}).strict();

export const serviceUpdateSchema = serviceCreateSchema
    .omit({ categoryId: true })
    .partial()
    .extend({
        categoryId: z.string().uuid().optional(),
        isActive: z.boolean().optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
        message: 'Provide at least one service field to update.',
    });

export const serviceIdSchema = z.object({
    id: z.string().uuid('Service ID must be a valid UUID.'),
}).strict();

export const serviceCategoryIdSchema = z.object({
    id: z.string().uuid('Service category ID must be a valid UUID.'),
}).strict();

const paginationSchema = {
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    search: z.string().trim().min(1).max(150).optional(),
};

export const publicServiceQuerySchema = z.object({
    ...paginationSchema,
    category: z.string().trim().toLowerCase().min(1).max(140).optional(),
    featured: z.enum(['true', 'false']).transform((value) => value === 'true').optional(),
}).strict();

export const adminServiceQuerySchema = z.object(paginationSchema).strict();
