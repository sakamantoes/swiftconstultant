import express from 'express';
import { authenticate, authorizeRoles } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
    createEnquiry,
    getEnquiry,
    listEnquiries,
    updateEnquiry,
} from '../controllers/Enquiry.controller.js';
import {
    createServiceRequest,
    getServiceRequest,
    listServiceRequests,
    updateServiceRequest,
} from '../controllers/ServiceRequest.controller.js';
import {
    consultationRequestSchema,
    enquiryCreateSchema,
    enquiryIdSchema,
    enquiryListQuerySchema,
    enquiryUpdateSchema,
    flightRequestSchema,
    hotelReservationSchema,
    loungeReservationSchema,
    requestIdSchema,
    requestListQuerySchema,
    requestUpdateSchema,
} from '../validators/request.schemas.js';

const router = express.Router();
const requestReadRoles = [
    'SUPER_ADMIN',
    'ADMIN',
    'MANAGER',
    'CONSULTANT',
    'CUSTOMER_SUPPORT',
    'RESERVATION_OFFICER',
    'FINANCE_OFFICER',
];
const requestWriteRoles = [
    'SUPER_ADMIN',
    'ADMIN',
    'MANAGER',
    'CONSULTANT',
    'CUSTOMER_SUPPORT',
    'RESERVATION_OFFICER',
];
const enquiryReadRoles = [
    'SUPER_ADMIN',
    'ADMIN',
    'MANAGER',
    'CONSULTANT',
    'CUSTOMER_SUPPORT',
    'RESERVATION_OFFICER',
];

router.post('/enquiries', validate(enquiryCreateSchema), createEnquiry);
router.get(
    '/admin/enquiries',
    authenticate,
    authorizeRoles(...enquiryReadRoles),
    validate(enquiryListQuerySchema, 'query'),
    listEnquiries,
);
router.get(
    '/admin/enquiries/:id',
    authenticate,
    authorizeRoles(...enquiryReadRoles),
    validate(enquiryIdSchema, 'params'),
    getEnquiry,
);
router.patch(
    '/admin/enquiries/:id',
    authenticate,
    authorizeRoles(...enquiryReadRoles),
    validate(enquiryIdSchema, 'params'),
    validate(enquiryUpdateSchema),
    updateEnquiry,
);

router.post('/consultations', validate(consultationRequestSchema), (req, res, next) => (
    createServiceRequest('CONSULTATION', req, res, next)
));
router.post('/flights/requests', validate(flightRequestSchema), (req, res, next) => (
    createServiceRequest('FLIGHT', req, res, next)
));
router.post('/hotel-reservations', validate(hotelReservationSchema), (req, res, next) => (
    createServiceRequest('HOTEL', req, res, next)
));
router.post('/lounge-reservations', validate(loungeReservationSchema), (req, res, next) => (
    createServiceRequest('LOUNGE', req, res, next)
));

router.get(
    '/admin/requests',
    authenticate,
    authorizeRoles(...requestReadRoles),
    validate(requestListQuerySchema, 'query'),
    listServiceRequests,
);
router.get(
    '/admin/requests/:id',
    authenticate,
    authorizeRoles(...requestReadRoles),
    validate(requestIdSchema, 'params'),
    getServiceRequest,
);
router.patch(
    '/admin/requests/:id',
    authenticate,
    authorizeRoles(...requestWriteRoles),
    validate(requestIdSchema, 'params'),
    validate(requestUpdateSchema),
    updateServiceRequest,
);

export default router;
