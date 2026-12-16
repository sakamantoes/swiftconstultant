import { Op, UniqueConstraintError } from 'sequelize';
import { Service, ServiceCategory } from '../models/content.models.js';

const serviceCategoryAttributes = ['id', 'name', 'slug'];

function getPagination(page, limit, count) {
    return {
        page,
        limit,
        totalItems: count,
        totalPages: Math.ceil(count / limit),
    };
}

function getSearchWhere(search, fields) {
    if (!search) {
        return undefined;
    }

    return {
        [Op.or]: fields.map((field) => ({
            [field]: { [Op.like]: `%${search}%` },
        })),
    };
}

function sendConflict(res, error, resourceName) {
    if (error instanceof UniqueConstraintError) {
        return res.status(409).json({ message: `A ${resourceName} with this slug already exists.` });
    }

    return null;
}

export async function listPublicServiceCategories(req, res, next) {
    try {
        const categories = await ServiceCategory.findAll({
            where: { isActive: true },
            attributes: ['id', 'name', 'slug', 'description'],
            order: [['sortOrder', 'ASC'], ['name', 'ASC']],
        });

        return res.status(200).json({ data: categories });
    } catch (error) {
        return next(error);
    }
}

export async function listAdminServiceCategories(req, res, next) {
    try {
        const categories = await ServiceCategory.findAll({
            order: [['sortOrder', 'ASC'], ['name', 'ASC']],
        });

        return res.status(200).json({ data: categories });
    } catch (error) {
        return next(error);
    }
}

export async function createServiceCategory(req, res, next) {
    try {
        const category = await ServiceCategory.create(req.validated.body);
        return res.status(201).json({ data: category });
    } catch (error) {
        const conflict = sendConflict(res, error, 'service category');
        return conflict ?? next(error);
    }
}

export async function updateServiceCategory(req, res, next) {
    try {
        const category = await ServiceCategory.findByPk(req.validated.params.id);
        if (!category) {
            return res.status(404).json({ message: 'Service category not found.' });
        }

        await category.update(req.validated.body);
        return res.status(200).json({ data: category });
    } catch (error) {
        const conflict = sendConflict(res, error, 'service category');
        return conflict ?? next(error);
    }
}

export async function archiveServiceCategory(req, res, next) {
    try {
        const category = await ServiceCategory.findByPk(req.validated.params.id);
        if (!category) {
            return res.status(404).json({ message: 'Service category not found.' });
        }

        await category.update({ isActive: false });
        return res.status(200).json({ data: category });
    } catch (error) {
        return next(error);
    }
}

export async function listPublicServices(req, res, next) {
    try {
        const { page, limit, search, category, featured } = req.validated.query;
        const conditions = {
            isActive: true,
            isPublished: true,
        };
        if (featured !== undefined) {
            conditions.isFeatured = featured;
        }

        const { count, rows } = await Service.findAndCountAll({
            where: {
                ...conditions,
                ...getSearchWhere(search, ['name', 'shortDescription', 'description']),
            },
            include: [{
                model: ServiceCategory,
                as: 'category',
                attributes: serviceCategoryAttributes,
                where: {
                    isActive: true,
                    ...(category ? { slug: category } : {}),
                },
                required: true,
            }],
            limit,
            offset: (page - 1) * limit,
            order: [['sortOrder', 'ASC'], ['name', 'ASC']],
            distinct: true,
        });

        return res.status(200).json({
            data: rows,
            pagination: getPagination(page, limit, count),
        });
    } catch (error) {
        return next(error);
    }
}

export async function getPublicService(req, res, next) {
    try {
        const service = await Service.findOne({
            where: {
                slug: req.validated.params.slug,
                isActive: true,
                isPublished: true,
            },
            include: [{
                model: ServiceCategory,
                as: 'category',
                attributes: serviceCategoryAttributes,
                where: { isActive: true },
                required: true,
            }],
        });

        if (!service) {
            return res.status(404).json({ message: 'Service not found.' });
        }

        return res.status(200).json({ data: service });
    } catch (error) {
        return next(error);
    }
}

export async function listAdminServices(req, res, next) {
    try {
        const { page, limit, search } = req.validated.query;
        const { count, rows } = await Service.findAndCountAll({
            where: getSearchWhere(search, ['name', 'slug', 'description']),
            include: [{
                model: ServiceCategory,
                as: 'category',
                attributes: serviceCategoryAttributes,
                required: false,
            }],
            limit,
            offset: (page - 1) * limit,
            order: [['updatedAt', 'DESC']],
            distinct: true,
        });

        return res.status(200).json({
            data: rows,
            pagination: getPagination(page, limit, count),
        });
    } catch (error) {
        return next(error);
    }
}

export async function getAdminService(req, res, next) {
    try {
        const service = await Service.findByPk(req.validated.params.id, {
            include: [{ model: ServiceCategory, as: 'category' }],
        });
        if (!service) {
            return res.status(404).json({ message: 'Service not found.' });
        }

        return res.status(200).json({ data: service });
    } catch (error) {
        return next(error);
    }
}

async function ensureActiveCategory(categoryId, res) {
    const category = await ServiceCategory.findByPk(categoryId);
    if (!category || !category.isActive) {
        res.status(400).json({ message: 'Select an active service category.' });
        return false;
    }

    return true;
}

export async function createService(req, res, next) {
    try {
        const serviceData = req.validated.body;
        if (!(await ensureActiveCategory(serviceData.categoryId, res))) {
            return;
        }

        const service = await Service.create({
            ...serviceData,
            publishedAt: serviceData.isPublished ? new Date() : null,
        });
        return res.status(201).json({ data: service });
    } catch (error) {
        const conflict = sendConflict(res, error, 'service');
        return conflict ?? next(error);
    }
}

export async function updateService(req, res, next) {
    try {
        const service = await Service.findByPk(req.validated.params.id);
        if (!service) {
            return res.status(404).json({ message: 'Service not found.' });
        }

        const serviceData = req.validated.body;
        if (serviceData.categoryId && !(await ensureActiveCategory(serviceData.categoryId, res))) {
            return;
        }

        if (serviceData.isPublished && !service.publishedAt) {
            serviceData.publishedAt = new Date();
        }
        if (serviceData.isActive === true && service.archivedAt) {
            serviceData.archivedAt = null;
        }

        await service.update(serviceData);
        return res.status(200).json({ data: service });
    } catch (error) {
        const conflict = sendConflict(res, error, 'service');
        return conflict ?? next(error);
    }
}

export async function archiveService(req, res, next) {
    try {
        const service = await Service.findByPk(req.validated.params.id);
        if (!service) {
            return res.status(404).json({ message: 'Service not found.' });
        }

        await service.update({
            isActive: false,
            isPublished: false,
            archivedAt: new Date(),
        });
        return res.status(200).json({ data: service });
    } catch (error) {
        return next(error);
    }
}
