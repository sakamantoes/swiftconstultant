import { z } from 'zod';

const slugSchema = z.string()
    .trim()
    .toLowerCase()
    .transform((slug) => slug.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''))
    .pipe(z.string().min(1).max(200).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/));
const textListSchema = z.array(z.string().trim().min(1).max(500)).max(100);
const optionalUrlSchema = z.string()
    .trim()
    .url()
    .refine((value) => /^https?:\/\//i.test(value), 'URL must use HTTP or HTTPS.')
    .nullable()
    .optional();
const imageListSchema = z.array(
    z.string().trim().url().refine((value) => /^https?:\/\//i.test(value)),
).max(30);
const pagination = {
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    search: z.string().trim().min(1).max(150).optional(),
};
const publicPagination = {
    ...pagination,
    featured: z.enum(['true', 'false']).transform((value) => value === 'true').optional(),
};

const publishFields = {
    isPublished: z.boolean().default(false),
    isFeatured: z.boolean().default(false),
    sortOrder: z.number().int().min(0).max(100000).default(0),
};

export const destinationCreateSchema = z.object({
    name: z.string().trim().min(1).max(160),
    slug: slugSchema,
    countryCode: z.string().trim().length(2).toUpperCase().nullable().optional(),
    flagUrl: optionalUrlSchema,
    imageUrl: optionalUrlSchema,
    description: z.string().trim().min(1).max(20000),
    popularCities: textListSchema.default([]),
    attractions: textListSchema.default([]),
    visaInformation: z.string().trim().max(10000).nullable().optional(),
    travelRequirements: textListSchema.default([]),
    studyInformation: z.string().trim().max(10000).nullable().optional(),
    workInformation: z.string().trim().max(10000).nullable().optional(),
    travelAdvisory: z.string().trim().max(10000).nullable().optional(),
    estimatedCosts: z.record(z.string(), z.union([z.string().max(200), z.number().nonnegative()])).default({}),
    ...publishFields,
}).strict();

export const destinationUpdateSchema = destinationCreateSchema.partial()
    .extend({ isActive: z.boolean().optional() })
    .refine((data) => Object.keys(data).length > 0, {
        message: 'Provide at least one destination field to update.',
    });

const opportunityType = z.enum([
    'SCHOLARSHIP',
    'JOB',
    'STUDY',
    'WORK',
    'INTERNSHIP',
    'TRAINING',
    'TRAVEL',
    'OTHER',
]);

export const opportunityCreateSchema = z.object({
    type: opportunityType,
    title: z.string().trim().min(1).max(180),
    slug: slugSchema,
    country: z.string().trim().max(120).nullable().optional(),
    organisation: z.string().trim().max(180).nullable().optional(),
    imageUrl: optionalUrlSchema,
    description: z.string().trim().min(1).max(20000),
    eligibility: z.string().trim().max(10000).nullable().optional(),
    qualifications: z.string().trim().max(10000).nullable().optional(),
    requiredDocuments: textListSchema.default([]),
    deadline: z.coerce.date().nullable().optional(),
    applicationInstructions: z.string().trim().max(10000).nullable().optional(),
    externalUrl: optionalUrlSchema,
    ...publishFields,
}).strict();

export const opportunityUpdateSchema = opportunityCreateSchema.partial()
    .extend({ isActive: z.boolean().optional() })
    .refine((data) => Object.keys(data).length > 0, {
        message: 'Provide at least one opportunity field to update.',
    });

const promotionFieldsSchema = z.object({
    title: z.string().trim().min(1).max(180),
    slug: slugSchema,
    description: z.string().trim().min(1).max(20000),
    offerDetails: z.string().trim().max(500).nullable().optional(),
    termsAndConditions: z.string().trim().max(10000).nullable().optional(),
    startsAt: z.coerce.date(),
    endsAt: z.coerce.date().nullable().optional(),
    bannerUrl: optionalUrlSchema,
    ...publishFields,
}).strict();

export const promotionCreateSchema = promotionFieldsSchema.refine((promotion) => (
    !promotion.endsAt || promotion.endsAt > promotion.startsAt
), {
    path: ['endsAt'],
    message: 'Promotion end date must be after its start date.',
});

export const promotionUpdateSchema = promotionFieldsSchema.partial()
    .extend({ isActive: z.boolean().optional() })
    .refine((data) => Object.keys(data).length > 0, {
        message: 'Provide at least one promotion field to update.',
    });

const venueFields = {
    name: z.string().trim().min(1).max(180),
    slug: slugSchema,
    description: z.string().trim().min(1).max(20000),
    country: z.string().trim().min(1).max(120),
    city: z.string().trim().min(1).max(120),
    address: z.string().trim().max(500).nullable().optional(),
    facilities: textListSchema.default([]),
    imageUrls: imageListSchema.default([]),
    priceFromKobo: z.number().int().nonnegative().nullable().optional(),
    currency: z.enum(['NGN', 'USD', 'GBP', 'EUR']).default('NGN'),
    contactPhone: z.string().trim().max(32).nullable().optional(),
    contactEmail: z.string().trim().email().max(254).toLowerCase().nullable().optional(),
    ...publishFields,
};

export const hotelCreateSchema = z.object({
    ...venueFields,
    roomTypes: z.array(z.object({
        name: z.string().trim().min(1).max(120),
        description: z.string().trim().max(1000).optional(),
        amenities: textListSchema.default([]),
    }).strict()).max(50).default([]),
}).strict();

export const hotelUpdateSchema = hotelCreateSchema.partial()
    .extend({ isActive: z.boolean().optional() })
    .refine((data) => Object.keys(data).length > 0, {
        message: 'Provide at least one hotel field to update.',
    });

export const loungeCreateSchema = z.object({
    ...venueFields,
    airportCode: z.string().trim().min(3).max(8).toUpperCase(),
    airportName: z.string().trim().max(180).nullable().optional(),
    terminal: z.string().trim().max(80).nullable().optional(),
    services: textListSchema.default([]),
    operatingHours: z.record(z.string(), z.string().max(100)).default({}),
}).strict();

export const loungeUpdateSchema = loungeCreateSchema.partial()
    .extend({ isActive: z.boolean().optional() })
    .refine((data) => Object.keys(data).length > 0, {
        message: 'Provide at least one lounge field to update.',
    });

export const venuePublicQuerySchema = z.object({
    ...publicPagination,
    country: z.string().trim().min(1).max(120).optional(),
    city: z.string().trim().min(1).max(120).optional(),
    airportCode: z.string().trim().min(3).max(8).toUpperCase().optional(),
}).strict();

export const destinationPublicQuerySchema = z.object({
    ...publicPagination,
    countryCode: z.string().trim().length(2).toUpperCase().optional(),
}).strict();

export const opportunityPublicQuerySchema = z.object({
    ...publicPagination,
    type: opportunityType.optional(),
    country: z.string().trim().min(1).max(120).optional(),
}).strict();

export const promotionPublicQuerySchema = z.object(publicPagination).strict();

export const adminListingQuerySchema = z.object({
    ...pagination,
    isActive: z.enum(['true', 'false']).transform((value) => value === 'true').optional(),
    isPublished: z.enum(['true', 'false']).transform((value) => value === 'true').optional(),
}).strict();

export const listingSlugSchema = z.object({
    slug: z.string().trim().min(1).max(200),
}).strict();

export const listingIdSchema = z.object({
    id: z.string().uuid(),
}).strict();
