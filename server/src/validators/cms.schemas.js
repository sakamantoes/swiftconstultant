import { z } from 'zod';

const slugSchema = (maxLength) => z.string()
    .trim()
    .toLowerCase()
    .transform((slug) => slug.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''))
    .pipe(z.string().min(1).max(maxLength).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/));
const textListSchema = z.array(z.string().trim().min(1).max(200)).max(50);
const urlSchema = z.string()
    .trim()
    .url()
    .refine((value) => /^https?:\/\//i.test(value), 'URL must use HTTP or HTTPS.')
    .nullable()
    .optional();
const publishFields = {
    isPublished: z.boolean().default(false),
    isFeatured: z.boolean().default(false),
    sortOrder: z.number().int().min(0).max(100000).default(0),
};
const pagination = {
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    search: z.string().trim().min(1).max(150).optional(),
    featured: z.enum(['true', 'false']).transform((value) => value === 'true').optional(),
};

function createUpdateSchema(schema, resource) {
    return schema.partial()
        .extend({ isActive: z.boolean().optional() })
        .refine((data) => Object.keys(data).length > 0, {
            message: `Provide at least one ${resource} field to update.`,
        });
}

export const cmsCategoryCreateSchema = z.object({
    name: z.string().trim().min(1).max(120),
    slug: slugSchema(140),
    description: z.string().trim().max(5000).nullable().optional(),
    sortOrder: z.number().int().min(0).max(100000).default(0),
}).strict();
export const cmsCategoryUpdateSchema = createUpdateSchema(cmsCategoryCreateSchema, 'category');
export const cmsCategoryIdSchema = z.object({ id: z.string().uuid() }).strict();
export const cmsIdSchema = cmsCategoryIdSchema;
export const cmsSlugSchema = z.object({ slug: z.string().trim().min(1).max(240) }).strict();
export const cmsAdminQuerySchema = z.object({
    page: pagination.page,
    limit: pagination.limit,
    search: pagination.search,
    isActive: z.enum(['true', 'false']).transform((value) => value === 'true').optional(),
    isPublished: z.enum(['true', 'false']).transform((value) => value === 'true').optional(),
}).strict();

export const blogPostCreateSchema = z.object({
    categoryId: z.string().uuid(),
    title: z.string().trim().min(1).max(220),
    slug: slugSchema(240),
    excerpt: z.string().trim().min(1).max(500),
    content: z.string().trim().min(1).max(100000),
    tags: textListSchema.default([]),
    featuredImageUrl: urlSchema,
    seoTitle: z.string().trim().max(180).nullable().optional(),
    seoDescription: z.string().trim().max(320).nullable().optional(),
    ...publishFields,
}).strict();
export const blogPostUpdateSchema = createUpdateSchema(blogPostCreateSchema, 'blog post');
export const blogPostPublicQuerySchema = z.object({
    ...pagination,
    category: slugSchema(140).optional(),
}).strict();

export const faqCreateSchema = z.object({
    categoryId: z.string().uuid(),
    question: z.string().trim().min(1).max(500),
    slug: slugSchema(220),
    answer: z.string().trim().min(1).max(30000),
    ...publishFields,
}).strict();
export const faqUpdateSchema = createUpdateSchema(faqCreateSchema, 'FAQ');
export const faqPublicQuerySchema = z.object({
    ...pagination,
    category: slugSchema(140).optional(),
}).strict();

export const testimonialCreateSchema = z.object({
    customerName: z.string().trim().min(1).max(160),
    slug: slugSchema(220),
    displayName: z.string().trim().max(160).nullable().optional(),
    serviceName: z.string().trim().max(180).nullable().optional(),
    quote: z.string().trim().min(1).max(10000),
    rating: z.number().int().min(1).max(5).nullable().optional(),
    imageUrl: urlSchema,
    isApproved: z.boolean().default(false),
    ...publishFields,
}).strict();
export const testimonialUpdateSchema = createUpdateSchema(testimonialCreateSchema, 'testimonial');
export const testimonialPublicQuerySchema = z.object(pagination).strict();

const pageSectionSchema = z.object({
    key: z.string().trim().min(1).max(100),
    heading: z.string().trim().max(300).optional(),
    body: z.string().trim().max(20000).optional(),
    imageUrl: urlSchema,
    ctaLabel: z.string().trim().max(100).optional(),
    ctaUrl: urlSchema,
}).strict();
export const pageCreateSchema = z.object({
    title: z.string().trim().min(1).max(180),
    slug: slugSchema(200),
    summary: z.string().trim().max(500).nullable().optional(),
    content: z.string().trim().min(1).max(100000),
    sections: z.array(pageSectionSchema).max(50).default([]),
    seoTitle: z.string().trim().max(180).nullable().optional(),
    seoDescription: z.string().trim().max(320).nullable().optional(),
    ...publishFields,
}).strict();
export const pageUpdateSchema = createUpdateSchema(pageCreateSchema, 'page');
export const pagePublicQuerySchema = z.object(pagination).strict();

const bannerFields = z.object({
    title: z.string().trim().min(1).max(180),
    slug: slugSchema(200),
    subtitle: z.string().trim().max(500).nullable().optional(),
    imageUrl: z.string().trim().url().refine((value) => /^https?:\/\//i.test(value)),
    linkUrl: urlSchema,
    placement: z.enum(['HOMEPAGE_HERO', 'HOMEPAGE_PROMOTION', 'GENERAL']).default('GENERAL'),
    startsAt: z.coerce.date().nullable().optional(),
    endsAt: z.coerce.date().nullable().optional(),
    ...publishFields,
}).strict();
export const bannerCreateSchema = bannerFields.refine((banner) => (
    !banner.startsAt || !banner.endsAt || banner.endsAt > banner.startsAt
), {
    path: ['endsAt'],
    message: 'Banner end date must be after its start date.',
});
export const bannerUpdateSchema = bannerFields.partial()
    .extend({ isActive: z.boolean().optional() })
    .refine((data) => Object.keys(data).length > 0, {
        message: 'Provide at least one banner field to update.',
    })
    .refine((banner) => {
        if (!banner.startsAt || !banner.endsAt) return true;
        return banner.endsAt > banner.startsAt;
    }, {
        path: ['endsAt'],
        message: 'Banner end date must be after its start date.',
    });
export const bannerPublicQuerySchema = z.object({
    ...pagination,
    placement: z.enum(['HOMEPAGE_HERO', 'HOMEPAGE_PROMOTION', 'GENERAL']).optional(),
}).strict();
