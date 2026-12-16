import express from 'express';
import {
    authorizeRoles,
    authenticate,
} from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
    customerIdSchema,
    customerListQuerySchema,
    customerUpdateSchema,
} from '../validators/customer.schemas.js';
import {
    getCustomer,
    listCustomers,
    updateCustomer,
} from '../controllers/Customer.controller.js';

const router = express.Router();

const readRoles = [
    'SUPER_ADMIN',
    'ADMIN',
    'MANAGER',
    'CONSULTANT',
    'CUSTOMER_SUPPORT',
    'RESERVATION_OFFICER',
    'FINANCE_OFFICER',
];
const updateRoles = ['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'CUSTOMER_SUPPORT'];

router.get(
    '/',
    authenticate,
    authorizeRoles(...readRoles),
    validate(customerListQuerySchema, 'query'),
    listCustomers,
);
router.get(
    '/:id',
    authenticate,
    authorizeRoles(...readRoles),
    validate(customerIdSchema, 'params'),
    getCustomer,
);
router.patch(
    '/:id',
    authenticate,
    authorizeRoles(...updateRoles),
    validate(customerIdSchema, 'params'),
    validate(customerUpdateSchema),
    updateCustomer,
);

export default router;
