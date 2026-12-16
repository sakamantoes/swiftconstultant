import { z } from 'zod';

const cloudinaryImageUrl = z.string().trim().url().refine(
    (value) => /^https:\/\/res\.cloudinary\.com\/[a-z0-9_-]+\/image\/upload\//i.test(value),
    'Image URL must be a secure Cloudinary image URL.',
);

export const mediaAssetCreateSchema = z.object({
    url: cloudinaryImageUrl,
    publicId: z.string().trim().min(1).max(255),
    originalFilename: z.string().trim().min(1).max(255),
    format: z.enum(['jpg', 'jpeg', 'png', 'webp']),
    bytes: z.number().int().positive().max(5 * 1024 * 1024),
    width: z.number().int().positive(),
    height: z.number().int().positive(),
}).strict();
