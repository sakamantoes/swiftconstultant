import express from 'express';
import { authenticate, authorizeRoles } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
    createNotification,
    getDashboard,
    getRequestReport,
    listAuditLogs,
    listNotifications,
    listPublicSettings,
    listSettings,
    markAllNotificationsRead,
    markNotificationRead,
    upsertSetting,
} from '../controllers/Operations.controller.js';
import {
    auditQuerySchema,
    notificationCreateSchema,
    notificationsQuerySchema,
    operationIdSchema,
    reportDateQuerySchema,
    settingCreateSchema,
} from '../validators/operations.schemas.js';

const router = express.Router();
const readRoles = [
    'SUPER_ADMIN',
    'ADMIN',
    'MANAGER',
    'CONSULTANT',
    'CUSTOMER_SUPPORT',
    'RESERVATION_OFFICER',
    'FINANCE_OFFICER',
    'CONTENT_MANAGER',
];
const adminRoles = ['SUPER_ADMIN', 'ADMIN'];
const authenticateStaff = [authenticate];

router.get('/settings', listPublicSettings);
router.get('/notifications', ...authenticateStaff, validate(notificationsQuerySchema, 'query'), listNotifications);
router.patch('/notifications/read-all', ...authenticateStaff, markAllNotificationsRead);
router.patch(
    '/notifications/:id/read',
    ...authenticateStaff,
    validate(operationIdSchema, 'params'),
    markNotificationRead,
);

router.get('/admin/dashboard', authenticate, authorizeRoles(...readRoles), getDashboard);
router.get(
    '/admin/reports/requests',
    authenticate,
    authorizeRoles(...readRoles),
    validate(reportDateQuerySchema, 'query'),
    getRequestReport,
);
router.get(
    '/admin/audit-logs',
    authenticate,
    authorizeRoles(...adminRoles),
    validate(auditQuerySchema, 'query'),
    listAuditLogs,
);
router.get('/admin/settings', authenticate, authorizeRoles(...adminRoles), listSettings);
router.put(
    '/admin/settings',
    authenticate,
    authorizeRoles(...adminRoles),
    validate(settingCreateSchema),
    upsertSetting,
);
router.post(
    '/admin/notifications',
    authenticate,
    authorizeRoles(...adminRoles),
    validate(notificationCreateSchema),
    createNotification,
);

export default router;
