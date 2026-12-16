import express from 'express';
import { registerStaffRequest } from '../controllers/Staff.controller.js';
import { validate } from '../middlewares/validate.middleware.js';
import { staffSelfRegisterSchema } from '../validators/auth.schemas.js';

const router = express.Router();
router.post('/register', validate(staffSelfRegisterSchema), registerStaffRequest);

export default router;
