const VALIDATION_SOURCES = new Set(['body', 'params', 'query']);

export function validate(schema, source = 'body') {
    if (!schema || typeof schema.safeParse !== 'function') {
        throw new TypeError('Validation requires a Zod schema.');
    }

    if (!VALIDATION_SOURCES.has(source)) {
        throw new TypeError('Validation source must be body, params, or query.');
    }

    return (req, res, next) => {
        const result = schema.safeParse(req[source]);

        if (!result.success) {
            return res.status(400).json({
                message: 'Request validation failed.',
                errors: result.error.issues.map((issue) => ({
                    field: issue.path.join('.'),
                    message: issue.message,
                })),
            });
        }

        req.validated = {
            ...req.validated,
            [source]: result.data,
        };

        if (source === 'body') {
            req.body = result.data;
        } else if (source === 'params') {
            req.params = result.data;
        }

        return next();
    };
}
