import express from 'express';
import { listMedia, registerMediaAsset } from '../controllers/Media.controller.js';
import { authenticate, authorizeRoles } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { mediaAssetCreateSchema } from '../validators/media.schemas.js';

const router = express.Router();
const contentRoles = ['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'CONTENT_MANAGER'];

router.get('/', authenticate, authorizeRoles(...contentRoles), listMedia);
router.post('/', authenticate, authorizeRoles(...contentRoles), validate(mediaAssetCreateSchema), registerMediaAsset);

export default router;
