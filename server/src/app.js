import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import morgan from 'morgan';
import { rateLimit } from 'express-rate-limit';
import { ValidationError as SequelizeValidationError, DatabaseError, ForeignKeyConstraintError } from 'sequelize';
import { envConfig } from './config/constant.js';
import { sequelize } from './config/db.js';
import authRoutes from './routes/auth.routes.js';
import customerRoutes from './routes/customer.routes.js';
import { adminRouter as adminServiceRoutes, publicRouter as serviceRoutes } from './routes/service.routes.js';
import businessRoutes from './routes/business.routes.js';
import staffRoutes from './routes/staff.routes.js';
import staffPublicRoutes from './routes/staff-public.routes.js';
import { adminRouter as adminListingRoutes, publicRouter as listingRoutes } from './routes/listing.routes.js';
import { adminRouter as adminCmsRoutes, publicRouter as cmsRoutes } from './routes/cms.routes.js';
import operationsRoutes from './routes/operations.routes.js';
import { auditWrites } from './middlewares/audit.middleware.js';
import mediaRoutes from './routes/media.routes.js';
import chatRoutes from './routes/chat.routes.js';
import customerAuthRoutes from './routes/customer-auth.routes.js';
import customerPortalRoutes from './routes/customer-portal.routes.js';

const app = express();

app.disable('x-powered-by');
app.use(helmet());
app.use(cors({
    credentials: true,
    origin(origin, callback) {
        if (!origin || envConfig.CORS_ORIGINS.length === 0 || envConfig.CORS_ORIGINS.includes(origin)) {
            return callback(null, true);
        }

        return callback(null, false);
    },
}));
app.use(morgan(envConfig.NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.use('/api', rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 500,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
}));
app.use(auditWrites);
app.use('/api/v1', (req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
});

app.get('/api/v1/health', async (req, res, next) => {
    try {
        await sequelize.authenticate();
        return res.status(200).json({ status: 'ok', database: 'connected' });
    } catch (error) {
        return next(error);
    }
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/customer-auth', customerAuthRoutes);
app.use('/api/v1/customer-portal', customerPortalRoutes);
app.use('/api/v1/admin/customers', customerRoutes);
app.use('/api/v1/services', serviceRoutes);
app.use('/api/v1/admin/services', adminServiceRoutes);
app.use('/api/v1/admin/staff', staffRoutes);
app.use('/api/v1/staff', staffPublicRoutes);
app.use('/api/v1/admin/media', mediaRoutes);
app.use('/api/v1', chatRoutes);
app.use('/api/v1/admin', adminListingRoutes);
app.use('/api/v1/admin', adminCmsRoutes);
app.use('/api/v1', listingRoutes);
app.use('/api/v1', cmsRoutes);
app.use('/api/v1', operationsRoutes);
app.use('/api/v1', businessRoutes);

app.use((req, res) => {
    res.status(404).json({ message: 'Route not found.' });
});

app.use((error, req, res, next) => {
    if (res.headersSent) {
        return next(error);
    }

    if (error instanceof SequelizeValidationError) {
        return res.status(400).json({
            message: 'Request data is invalid.',
            errors: error.errors.map(({ path, message }) => ({ field: path, message })),
        });
    }

    if (error instanceof ForeignKeyConstraintError) {
        return res.status(400).json({ message: 'A related record is invalid or unavailable.' });
    }

    if (error instanceof DatabaseError) {
        const databaseCode = error.parent?.code || error.original?.code;
        const databaseMessage = error.parent?.sqlMessage || error.original?.sqlMessage || error.message;
        console.error('Database request failed:', {
            code: databaseCode || 'UNKNOWN_DATABASE_ERROR',
            message: databaseMessage,
            path: req.originalUrl.split('?')[0],
        });

        if (databaseCode === 'ER_NO_SUCH_TABLE' || databaseCode === 'ER_BAD_FIELD_ERROR') {
            return res.status(503).json({
                message: 'The database setup is incomplete because required tables or columns are missing. Please contact support. If you manage this site, apply the latest database migrations.',
            });
        }

        if (['ECONNREFUSED', 'ETIMEDOUT', 'ECONNRESET', 'EHOSTUNREACH', 'PROTOCOL_CONNECTION_LOST'].includes(databaseCode)) {
            return res.status(503).json({ message: 'The database is temporarily unavailable. Please try again in a few minutes.' });
        }

        if (databaseCode === 'ER_DUP_ENTRY') {
            return res.status(409).json({ message: 'A record with these details already exists. Check the email address and try signing in.' });
        }

        if (databaseCode === 'ER_DATA_TOO_LONG' || databaseCode === 'ER_BAD_NULL_ERROR') {
            return res.status(400).json({ message: 'Some submitted information is too long or missing. Review the form fields and try again.' });
        }

        return res.status(500).json({ message: 'We could not save your information because of a database error. Please try again later or contact support.' });
    }

    if (error?.type === 'entity.too.large') {
        return res.status(413).json({ message: 'Request body is too large.' });
    }

    if (error instanceof SyntaxError && 'body' in error) {
        return res.status(400).json({ message: 'Request body must contain valid JSON.' });
    }

    console.error('Unhandled request error:', error?.name || 'UnknownError');
    return res.status(500).json({ message: 'An unexpected server error occurred.' });
});

export default app;
