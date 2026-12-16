import express from 'express';
import { authenticate, authorizeRoles } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { createListingController } from '../controllers/Listing.controller.js';
import {
    adminListingQuerySchema,
    destinationCreateSchema,
    destinationPublicQuerySchema,
    destinationUpdateSchema,
    listingIdSchema,
    listingSlugSchema,
    hotelCreateSchema,
    hotelUpdateSchema,
    loungeCreateSchema,
    loungeUpdateSchema,
    opportunityCreateSchema,
    opportunityPublicQuerySchema,
    opportunityUpdateSchema,
    promotionCreateSchema,
    promotionPublicQuerySchema,
    promotionUpdateSchema,
    venuePublicQuerySchema,
} from '../validators/listing.schemas.js';

const publicRouter = express.Router();
const adminRouter = express.Router();
const contentRoles = ['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'CONTENT_MANAGER'];
const requireContentRole = [authenticate, authorizeRoles(...contentRoles)];

const resources = {
    destinations: {
        querySchema: destinationPublicQuerySchema,
        createSchema: destinationCreateSchema,
        updateSchema: destinationUpdateSchema,
    },
    opportunities: {
        querySchema: opportunityPublicQuerySchema,
        createSchema: opportunityCreateSchema,
        updateSchema: opportunityUpdateSchema,
    },
    promotions: {
        querySchema: promotionPublicQuerySchema,
        createSchema: promotionCreateSchema,
        updateSchema: promotionUpdateSchema,
    },
    hotels: {
        querySchema: venuePublicQuerySchema,
        createSchema: hotelCreateSchema,
        updateSchema: hotelUpdateSchema,
    },
    lounges: {
        querySchema: venuePublicQuerySchema,
        createSchema: loungeCreateSchema,
        updateSchema: loungeUpdateSchema,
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
        validate(listingSlugSchema, 'params'),
        handlers.getPublic,
    );

    adminRouter.get(
        `/${resourceName}`,
        ...requireContentRole,
        validate(adminListingQuerySchema, 'query'),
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
        validate(listingIdSchema, 'params'),
        handlers.getAdmin,
    );
    adminRouter.patch(
        `/${resourceName}/:id`,
        ...requireContentRole,
        validate(listingIdSchema, 'params'),
        validate(schemas.updateSchema),
        handlers.update,
    );
    adminRouter.delete(
        `/${resourceName}/:id`,
        ...requireContentRole,
        validate(listingIdSchema, 'params'),
        handlers.archive,
    );
}

export { adminRouter, publicRouter };
