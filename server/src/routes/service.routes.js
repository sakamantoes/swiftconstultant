import express from 'express';
import { z } from 'zod';
import { authenticate, authorizeRoles } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
    archiveService,
    archiveServiceCategory,
    createService,
    createServiceCategory,
    getAdminService,
    getPublicService,
    listAdminServiceCategories,
    listAdminServices,
    listPublicServiceCategories,
    listPublicServices,
    updateService,
    updateServiceCategory,
} from '../controllers/Service.controller.js';
import {
    adminServiceQuerySchema,
    publicServiceQuerySchema,
    serviceCategoryCreateSchema,
    serviceCategoryIdSchema,
    serviceCategoryUpdateSchema,
    serviceCreateSchema,
    serviceIdSchema,
    serviceUpdateSchema,
} from '../validators/service.schemas.js';

const publicRouter = express.Router();
const adminRouter = express.Router();

const contentRoles = ['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'CONTENT_MANAGER'];
const requireContentRole = [authenticate, authorizeRoles(...contentRoles)];

publicRouter.get('/categories', listPublicServiceCategories);
publicRouter.get('/', validate(publicServiceQuerySchema, 'query'), listPublicServices);
publicRouter.get(
    '/:slug',
    validate(z.object({
        slug: z.string().trim().min(1).max(180),
    }).strict(), 'params'),
    getPublicService,
);

adminRouter.get('/categories', ...requireContentRole, listAdminServiceCategories);
adminRouter.post(
    '/categories',
    ...requireContentRole,
    validate(serviceCategoryCreateSchema),
    createServiceCategory,
);
adminRouter.patch(
    '/categories/:id',
    ...requireContentRole,
    validate(serviceCategoryIdSchema, 'params'),
    validate(serviceCategoryUpdateSchema),
    updateServiceCategory,
);
adminRouter.delete(
    '/categories/:id',
    ...requireContentRole,
    validate(serviceCategoryIdSchema, 'params'),
    archiveServiceCategory,
);
adminRouter.get(
    '/',
    ...requireContentRole,
    validate(adminServiceQuerySchema, 'query'),
    listAdminServices,
);
adminRouter.post(
    '/',
    ...requireContentRole,
    validate(serviceCreateSchema),
    createService,
);
adminRouter.get(
    '/:id',
    ...requireContentRole,
    validate(serviceIdSchema, 'params'),
    getAdminService,
);
adminRouter.patch(
    '/:id',
    ...requireContentRole,
    validate(serviceIdSchema, 'params'),
    validate(serviceUpdateSchema),
    updateService,
);
adminRouter.delete(
    '/:id',
    ...requireContentRole,
    validate(serviceIdSchema, 'params'),
    archiveService,
);

export { adminRouter, publicRouter };
