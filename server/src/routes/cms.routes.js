import express from 'express';
import { BlogCategory, FAQCategory } from '../models/content.models.js';
import { createCmsCategoryController } from '../controllers/CmsCategory.controller.js';
import { createListingController } from '../controllers/Listing.controller.js';
import { authenticate, authorizeRoles } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
    bannerCreateSchema,
    bannerPublicQuerySchema,
    bannerUpdateSchema,
    blogPostCreateSchema,
    blogPostPublicQuerySchema,
    blogPostUpdateSchema,
    cmsAdminQuerySchema,
    cmsCategoryCreateSchema,
    cmsCategoryIdSchema,
    cmsCategoryUpdateSchema,
    cmsIdSchema,
    cmsSlugSchema,
    faqCreateSchema,
    faqPublicQuerySchema,
    faqUpdateSchema,
    pageCreateSchema,
    pagePublicQuerySchema,
    pageUpdateSchema,
    testimonialCreateSchema,
    testimonialPublicQuerySchema,
    testimonialUpdateSchema,
} from '../validators/cms.schemas.js';

const publicRouter = express.Router();
const adminRouter = express.Router();
const contentRoles = ['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'CONTENT_MANAGER'];
const requireContentRole = [authenticate, authorizeRoles(...contentRoles)];

const resources = {
    'blog-posts': {
        querySchema: blogPostPublicQuerySchema,
        createSchema: blogPostCreateSchema,
        updateSchema: blogPostUpdateSchema,
    },
    faqs: {
        querySchema: faqPublicQuerySchema,
        createSchema: faqCreateSchema,
        updateSchema: faqUpdateSchema,
    },
    testimonials: {
        querySchema: testimonialPublicQuerySchema,
        createSchema: testimonialCreateSchema,
        updateSchema: testimonialUpdateSchema,
    },
    pages: {
        querySchema: pagePublicQuerySchema,
        createSchema: pageCreateSchema,
        updateSchema: pageUpdateSchema,
    },
    banners: {
        querySchema: bannerPublicQuerySchema,
        createSchema: bannerCreateSchema,
        updateSchema: bannerUpdateSchema,
    },
};

for (const [resourceName, schemas] of Object.entries(resources)) {
    const handlers = createListingController(resourceName);
    publicRouter.get(
        `/${resourceName}`,
        validate(schemas.querySchema, 'query'),
        handlers.listPublic,
    );
    publicRouter.get(
        `/${resourceName}/:slug`,
        validate(cmsSlugSchema, 'params'),
        handlers.getPublic,
    );
    adminRouter.get(
        `/${resourceName}`,
        ...requireContentRole,
        validate(cmsAdminQuerySchema, 'query'),
        handlers.listAdmin,
    );
    adminRouter.post(
        `/${resourceName}`,
        ...requireContentRole,
        validate(schemas.createSchema),
        handlers.create,
    );
    adminRouter.get(
        `/${resourceName}/:id`,
        ...requireContentRole,
        validate(cmsIdSchema, 'params'),
        handlers.getAdmin,
    );
    adminRouter.patch(
        `/${resourceName}/:id`,
        ...requireContentRole,
        validate(cmsIdSchema, 'params'),
        validate(schemas.updateSchema),
        handlers.update,
    );
    adminRouter.delete(
        `/${resourceName}/:id`,
        ...requireContentRole,
        validate(cmsIdSchema, 'params'),
        handlers.archive,
    );
}

for (const [resourceName, model] of Object.entries({
    'blog-categories': BlogCategory,
    'faq-categories': FAQCategory,
})) {
    const handlers = createCmsCategoryController(model, resourceName);
    publicRouter.get(`/${resourceName}`, handlers.listPublic);
    adminRouter.get(`/${resourceName}`, ...requireContentRole, handlers.listAdmin);
    adminRouter.post(
        `/${resourceName}`,
        ...requireContentRole,
        validate(cmsCategoryCreateSchema),
        handlers.create,
    );
    adminRouter.patch(
        `/${resourceName}/:id`,
        ...requireContentRole,
        validate(cmsCategoryIdSchema, 'params'),
        validate(cmsCategoryUpdateSchema),
        handlers.update,
    );
    adminRouter.delete(
        `/${resourceName}/:id`,
        ...requireContentRole,
        validate(cmsCategoryIdSchema, 'params'),
        handlers.archive,
    );
}

export { adminRouter, publicRouter };
