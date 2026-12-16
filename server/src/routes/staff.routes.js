import express from 'express';
import { authenticate, authorizeRoles } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
    createStaff,
    getStaff,
    listStaff,
    updateStaff,
} from '../controllers/Staff.controller.js';
import {
    staffCreateSchema,
    staffIdSchema,
    staffListQuerySchema,
    staffUpdateSchema,
} from '../validators/auth.schemas.js';

const router = express.Router();
const readStaff = [authenticate, authorizeRoles('SUPER_ADMIN', 'ADMIN', 'MANAGER', 'CONSULTANT', 'CUSTOMER_SUPPORT', 'RESERVATION_OFFICER', 'FINANCE_OFFICER', 'CONTENT_MANAGER')];
const manageStaff = [authenticate, authorizeRoles('SUPER_ADMIN')];

router.get('/', ...readStaff, validate(staffListQuerySchema, 'query'), listStaff);
router.post('/', ...manageStaff, validate(staffCreateSchema), createStaff);
router.get('/:id', ...readStaff, validate(staffIdSchema, 'params'), getStaff);
router.patch(
    '/:id',
    ...manageStaff,
    validate(staffIdSchema, 'params'),
    validate(staffUpdateSchema),
    updateStaff,
);

export default router;
