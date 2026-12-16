import { AuditLog } from '../models/operations.models.js';

const auditedMethods = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export function auditWrites(req, res, next) {
    if (!auditedMethods.has(req.method)) {
        return next();
    }

    res.once('finish', () => {
        const requestPath = req.originalUrl.split('?')[0];
        if (res.statusCode < 200 || res.statusCode >= 400 || !requestPath.startsWith('/api/v1/')) {
            return;
        }

        const pathParts = requestPath.split('/').filter(Boolean);
        const resourceId = pathParts.find((part) => (
            /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(part)
        ));
        void AuditLog.create({
            actorId: req.user?.id ?? null,
            action: req.method,
            resourceType: pathParts.slice(2, 4).join('/') || 'api',
            resourceId: resourceId ?? null,
            requestPath: requestPath.slice(0, 500),
            ipAddress: req.ip?.slice(0, 45) ?? null,
            userAgent: req.get('user-agent')?.slice(0, 500) ?? null,
            statusCode: res.statusCode,
        }).catch((error) => {
            console.error('Audit log write failed:', error?.name || 'UnknownError');
        });
    });

    return next();
}
