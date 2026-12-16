import express from 'express';
import { rateLimit } from 'express-rate-limit';
import { login, logoutStaff, refreshStaffSession } from '../controllers/Auth.controller.js';
import { validate } from '../middlewares/validate.middleware.js';
import { loginSchema } from '../validators/auth.schemas.js';

const router = express.Router();

const loginRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { message: 'Too many login attempts. Please try again later.' },
});

router.post('/login', loginRateLimiter, validate(loginSchema), login);
router.post('/refresh', refreshStaffSession);
router.post('/logout', logoutStaff);

export default router;
