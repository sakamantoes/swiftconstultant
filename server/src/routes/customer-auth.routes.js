import express from 'express';
import { rateLimit } from 'express-rate-limit';
import {
    loginCustomer,
    logoutCustomer,
    refreshCustomerSession,
    registerCustomer,
    requestCustomerPasswordReset,
    resetCustomerPassword,
    verifyCustomerEmail,
} from '../controllers/CustomerAuth.controller.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
    customerEmailSchema,
    customerLoginSchema,
    customerPasswordResetSchema,
    customerRegisterSchema,
    customerTokenSchema,
} from '../validators/customer-auth.schemas.js';

const router = express.Router();
const accountRateLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
});

router.post('/register', accountRateLimit, validate(customerRegisterSchema), registerCustomer);
router.post('/verify-email', accountRateLimit, validate(customerTokenSchema), verifyCustomerEmail);
router.post('/login', accountRateLimit, validate(customerLoginSchema), loginCustomer);
router.post('/refresh', refreshCustomerSession);
router.post('/logout', logoutCustomer);
router.post('/forgot-password', accountRateLimit, validate(customerEmailSchema), requestCustomerPasswordReset);
router.post('/reset-password', accountRateLimit, validate(customerPasswordResetSchema), resetCustomerPassword);

export default router;
