import { Op, UniqueConstraintError } from 'sequelize';
import {
    Banner,
    BlogCategory,
    BlogPost,
    Destination,
    FAQ,
    FAQCategory,
    Opportunity,
    Page,
    Promotion,
    Testimonial,
} from '../models/content.models.js';
import { Hotel } from '../models/hotels.models.js';
import { Lounge } from '../models/lounges.models.js';

const listings = {
    destinations: {
        model: Destination,
        searchFields: ['name', 'countryCode', 'description'],
    },
    opportunities: {
        model: Opportunity,
        searchFields: ['title', 'country', 'organisation', 'description'],
    },
    promotions: {
        model: Promotion,
        searchFields: ['title', 'description', 'offerDetails'],
    },
    hotels: {
        model: Hotel,
        searchFields: ['name', 'country', 'city', 'description'],
        countryField: 'country',
    },
    lounges: {
        model: Lounge,
        searchFields: ['name', 'country', 'city', 'airportCode', 'description'],
        countryField: 'country',
    },
    'blog-posts': {
        model: BlogPost,
        searchFields: ['title', 'excerpt', 'content'],
        categoryModel: BlogCategory,
    },
    faqs: {
        model: FAQ,
        searchFields: ['question', 'answer'],
        categoryModel: FAQCategory,
    },
    testimonials: {
        model: Testimonial,
        searchFields: ['customerName', 'displayName', 'serviceName', 'quote'],
        publicWhere: { isApproved: true },
    },
    pages: {
        model: Page,
        searchFields: ['title', 'slug', 'summary', 'content'],
    },
    banners: {
        model: Banner,
        searchFields: ['title', 'subtitle', 'placement'],
    },
};

function getListing(resourceName) {
    const listing = listings[resourceName];
    if (!listing) {
        throw new TypeError(`Unknown content listing: ${resourceName}`);
    }

    return listing;
}

function getOpportunityStatus(deadline, currentTime = new Date()) {
    if (!deadline) {
        return 'OPEN';
    }

    const timeRemaining = new Date(deadline).getTime() - currentTime.getTime();
    if (timeRemaining <= 0) {
        return 'CLOSED';
    }

    if (timeRemaining <= 14 * 24 * 60 * 60 * 1000) {
        return 'CLOSING_SOON';
    }

    return 'OPEN';
}

function addComputedFields(resourceName, record) {
    const data = record.toJSON();
    if (resourceName === 'opportunities') {
        data.opportunityStatus = getOpportunityStatus(data.deadline);
    }
    return data;
}

function buildSearchCondition(search, fields) {
    if (!search) {
        return undefined;
    }

    return {
        [Op.or]: fields.map((field) => ({
            [field]: { [Op.like]: `%${search}%` },
        })),
    };
}

function pagination(page, limit, count) {
    return { page, limit, totalItems: count, totalPages: Math.ceil(count / limit) };
}

function getPublicInclude(listing, categorySlug) {
    if (!listing.categoryModel) {
        return undefined;
    }
    return [{
        model: listing.categoryModel,
        as: 'category',
        attributes: ['id', 'name', 'slug'],
        where: {
            isActive: true,
            ...(categorySlug ? { slug: categorySlug } : {}),
        },
        required: true,
    }];
}

function getAdminInclude(listing) {
    if (!listing.categoryModel) {
        return undefined;
    }

    return [{
        model: listing.categoryModel,
        as: 'category',
        required: false,
    }];
}

function addPublicConditions(resourceName, query, where, conditions) {
    if (resourceName === 'promotions') {
        const now = new Date();
        where.startsAt = { [Op.lte]: now };
        conditions.push({ [Op.or]: [{ endsAt: null }, { endsAt: { [Op.gte]: now } }] });
    }
    if (resourceName === 'banners') {
        const now = new Date();
        conditions.push({
            [Op.or]: [{ startsAt: null }, { startsAt: { [Op.lte]: now } }],
        });
        conditions.push({
            [Op.or]: [{ endsAt: null }, { endsAt: { [Op.gte]: now } }],
        });
        if (query.placement) where.placement = query.placement;
    }
}

export function createListingController(resourceName) {
    const listing = getListing(resourceName);

    return {
        listPublic: async (req, res, next) => {
            try {
                const {
                    page,
                    limit,
                    search,
                    featured,
                    type,
                    country,
                    countryCode,
                    city,
                    airportCode,
                    category,
                    placement,
                } = req.validated.query;
                const where = { isActive: true, isPublished: true, ...listing.publicWhere };
                const conditions = [];
                const searchCondition = buildSearchCondition(search, listing.searchFields);
                if (searchCondition) conditions.push(searchCondition);
                if (featured !== undefined) where.isFeatured = featured;
                if (type && resourceName === 'opportunities') where.type = type;
                if (country && resourceName === 'opportunities') where.country = country;
                if (country && listing.countryField) where[listing.countryField] = country;
                if (countryCode && resourceName === 'destinations') {
                    where.countryCode = countryCode;
                }
                if (city && ['hotels', 'lounges'].includes(resourceName)) where.city = city;
                if (airportCode && resourceName === 'lounges') where.airportCode = airportCode;
                addPublicConditions(resourceName, { ...req.validated.query, placement }, where, conditions);
                if (conditions.length > 0) where[Op.and] = conditions;

                const { count, rows } = await listing.model.findAndCountAll({
                    where,
                    include: getPublicInclude(listing, category),
                    limit,
                    offset: (page - 1) * limit,
                    order: [['sortOrder', 'ASC'], ['createdAt', 'DESC']],
                    distinct: true,
                });

                return res.status(200).json({
                    data: rows.map((record) => addComputedFields(resourceName, record)),
                    pagination: pagination(page, limit, count),
                });
            } catch (error) {
                return next(error);
            }
        },

        getPublic: async (req, res, next) => {
            try {
                const where = {
                    slug: req.validated.params.slug,
                    isActive: true,
                    isPublished: true,
                    ...listing.publicWhere,
                };
                const conditions = [];
                addPublicConditions(resourceName, req.validated.query ?? {}, where, conditions);
                if (conditions.length > 0) where[Op.and] = conditions;

                const record = await listing.model.findOne({
                    where,
                    include: getPublicInclude(listing),
                });
                if (!record) {
                    return res.status(404).json({ message: 'Content not found.' });
                }

                return res.status(200).json({ data: addComputedFields(resourceName, record) });
            } catch (error) {
                return next(error);
            }
        },

        listAdmin: async (req, res, next) => {
            try {
                const { page, limit, search, isActive, isPublished } = req.validated.query;
                const where = {};
                if (isActive !== undefined) where.isActive = isActive;
                if (isPublished !== undefined) where.isPublished = isPublished;
                const searchCondition = buildSearchCondition(search, listing.searchFields);
                if (searchCondition) where[Op.and] = [searchCondition];

                const { count, rows } = await listing.model.findAndCountAll({
                    where,
                    include: getAdminInclude(listing),
                    limit,
                    offset: (page - 1) * limit,
                    order: [['updatedAt', 'DESC']],
                    distinct: true,
                });

                return res.status(200).json({
                    data: rows,
                    pagination: pagination(page, limit, count),
                });
            } catch (error) {
                return next(error);
            }
        },

        getAdmin: async (req, res, next) => {
            try {
                const record = await listing.model.findByPk(req.validated.params.id, {
                    include: getAdminInclude(listing),
                });
                if (!record) {
                    return res.status(404).json({ message: 'Content not found.' });
                }

                return res.status(200).json({ data: record });
            } catch (error) {
                return next(error);
            }
        },

        create: async (req, res, next) => {
            try {
                const values = req.validated.body;
                if (listing.categoryModel) {
                    const categoryRecord = await listing.categoryModel.findByPk(values.categoryId);
                    if (!categoryRecord || !categoryRecord.isActive) {
                        return res.status(400).json({ message: 'Select an active content category.' });
                    }
                }
                if (values.isPublished) values.publishedAt = new Date();
                const record = await listing.model.create(values);
                return res.status(201).json({ data: record });
            } catch (error) {
                if (error instanceof UniqueConstraintError) {
                    return res.status(409).json({ message: 'A record with this slug already exists.' });
                }
                return next(error);
            }
        },

        update: async (req, res, next) => {
            try {
                const record = await listing.model.findByPk(req.validated.params.id);
                if (!record) {
                    return res.status(404).json({ message: 'Content not found.' });
                }

                const updates = req.validated.body;
                if (resourceName === 'promotions') {
                    const startDate = updates.startsAt ?? record.startsAt;
                    const endDate = Object.hasOwn(updates, 'endsAt') ? updates.endsAt : record.endsAt;
                    if (endDate && new Date(endDate) <= new Date(startDate)) {
                        return res.status(400).json({
                            message: 'Promotion end date must be after its start date.',
                        });
                    }
                }
                if (resourceName === 'banners') {
                    const startDate = Object.hasOwn(updates, 'startsAt') ? updates.startsAt : record.startsAt;
                    const endDate = Object.hasOwn(updates, 'endsAt') ? updates.endsAt : record.endsAt;
                    if (startDate && endDate && new Date(endDate) <= new Date(startDate)) {
                        return res.status(400).json({
                            message: 'Banner end date must be after its start date.',
                        });
                    }
                }
                if (listing.categoryModel && updates.categoryId) {
                    const categoryRecord = await listing.categoryModel.findByPk(updates.categoryId);
                    if (!categoryRecord || !categoryRecord.isActive) {
                        return res.status(400).json({ message: 'Select an active content category.' });
                    }
                }
                if (updates.isPublished && !record.publishedAt) {
                    updates.publishedAt = new Date();
                }
                if (updates.isActive === true && record.archivedAt) {
                    updates.archivedAt = null;
                }

                await record.update(updates);
                return res.status(200).json({ data: record });
            } catch (error) {
                if (error instanceof UniqueConstraintError) {
                    return res.status(409).json({ message: 'A record with this slug already exists.' });
                }
                return next(error);
            }
        },

        archive: async (req, res, next) => {
            try {
                const record = await listing.model.findByPk(req.validated.params.id);
                if (!record) {
                    return res.status(404).json({ message: 'Content not found.' });
                }

                await record.update({
                    isActive: false,
                    isPublished: false,
                    archivedAt: new Date(),
                });
                return res.status(200).json({ data: record });
            } catch (error) {
                return next(error);
            }
        },
    };
}
