import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/db.js';

class ServiceCategory extends Model {}

ServiceCategory.init(
    {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true,
        },
        name: {
            type: DataTypes.STRING(120),
            allowNull: false,
            validate: {
                notEmpty: true,
                len: [1, 120],
            },
        },
        slug: {
            type: DataTypes.STRING(140),
            allowNull: false,
            unique: true,
            validate: {
                notEmpty: true,
            },
        },
        description: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        isActive: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: true,
        },
        sortOrder: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0,
        },
    },
    {
        sequelize,
        modelName: 'ServiceCategory',
        tableName: 'service_categories',
        timestamps: true,
        underscored: true,
    },
);

class Service extends Model {}

Service.init(
    {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true,
        },
        categoryId: {
            type: DataTypes.UUID,
            allowNull: false,
        },
        name: {
            type: DataTypes.STRING(160),
            allowNull: false,
            validate: {
                notEmpty: true,
                len: [1, 160],
            },
        },
        slug: {
            type: DataTypes.STRING(180),
            allowNull: false,
            unique: true,
            validate: {
                notEmpty: true,
            },
        },
        shortDescription: {
            type: DataTypes.STRING(300),
            allowNull: true,
        },
        description: {
            type: DataTypes.TEXT,
            allowNull: false,
            validate: {
                notEmpty: true,
            },
        },
        benefits: {
            type: DataTypes.JSON,
            allowNull: false,
            defaultValue: [],
        },
        requirements: {
            type: DataTypes.JSON,
            allowNull: false,
            defaultValue: [],
        },
        eligibility: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        requiredDocuments: {
            type: DataTypes.JSON,
            allowNull: false,
            defaultValue: [],
        },
        processSteps: {
            type: DataTypes.JSON,
            allowNull: false,
            defaultValue: [],
        },
        isPublished: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: false,
        },
        isFeatured: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: false,
        },
        isActive: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: true,
        },
        sortOrder: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0,
        },
        publishedAt: {
            type: DataTypes.DATE,
            allowNull: true,
        },
        archivedAt: {
            type: DataTypes.DATE,
            allowNull: true,
        },
    },
    {
        sequelize,
        modelName: 'Service',
        tableName: 'services',
        timestamps: true,
        underscored: true,
        indexes: [
            {
                unique: true,
                fields: ['slug'],
            },
            {
                fields: ['category_id', 'is_published', 'is_active'],
            },
        ],
    },
);

Service.belongsTo(ServiceCategory, {
    foreignKey: {
        name: 'categoryId',
        allowNull: false,
    },
    as: 'category',
    onDelete: 'RESTRICT',
    onUpdate: 'CASCADE',
});

ServiceCategory.hasMany(Service, {
    foreignKey: {
        name: 'categoryId',
        allowNull: false,
    },
    as: 'services',
});

const contentFlags = () => ({
    isPublished: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
    },
    isFeatured: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
    },
    isActive: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
    },
    sortOrder: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
    },
    publishedAt: {
        type: DataTypes.DATE,
        allowNull: true,
    },
    archivedAt: {
        type: DataTypes.DATE,
        allowNull: true,
    },
});

class Destination extends Model {}

Destination.init(
    {
        id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
        name: { type: DataTypes.STRING(160), allowNull: false },
        slug: { type: DataTypes.STRING(180), allowNull: false, unique: true },
        countryCode: { type: DataTypes.STRING(2), allowNull: true },
        flagUrl: { type: DataTypes.STRING(2048), allowNull: true },
        imageUrl: { type: DataTypes.STRING(2048), allowNull: true },
        description: { type: DataTypes.TEXT, allowNull: false },
        popularCities: { type: DataTypes.JSON, allowNull: false, defaultValue: [] },
        attractions: { type: DataTypes.JSON, allowNull: false, defaultValue: [] },
        visaInformation: { type: DataTypes.TEXT, allowNull: true },
        travelRequirements: { type: DataTypes.JSON, allowNull: false, defaultValue: [] },
        studyInformation: { type: DataTypes.TEXT, allowNull: true },
        workInformation: { type: DataTypes.TEXT, allowNull: true },
        travelAdvisory: { type: DataTypes.TEXT, allowNull: true },
        estimatedCosts: { type: DataTypes.JSON, allowNull: false, defaultValue: {} },
        ...contentFlags(),
    },
    {
        sequelize,
        modelName: 'Destination',
        tableName: 'destinations',
        timestamps: true,
        underscored: true,
        indexes: [
            { unique: true, fields: ['slug'] },
            { fields: ['is_published', 'is_active', 'is_featured'] },
        ],
    },
);

class Opportunity extends Model {}

Opportunity.init(
    {
        id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
        type: {
            type: DataTypes.ENUM('SCHOLARSHIP', 'JOB', 'STUDY', 'WORK', 'INTERNSHIP', 'TRAINING', 'TRAVEL', 'OTHER'),
            allowNull: false,
        },
        title: { type: DataTypes.STRING(180), allowNull: false },
        slug: { type: DataTypes.STRING(200), allowNull: false, unique: true },
        country: { type: DataTypes.STRING(120), allowNull: true },
        organisation: { type: DataTypes.STRING(180), allowNull: true },
        imageUrl: { type: DataTypes.STRING(2048), allowNull: true },
        description: { type: DataTypes.TEXT, allowNull: false },
        eligibility: { type: DataTypes.TEXT, allowNull: true },
        qualifications: { type: DataTypes.TEXT, allowNull: true },
        requiredDocuments: { type: DataTypes.JSON, allowNull: false, defaultValue: [] },
        deadline: { type: DataTypes.DATE, allowNull: true },
        applicationInstructions: { type: DataTypes.TEXT, allowNull: true },
        externalUrl: { type: DataTypes.STRING(2048), allowNull: true },
        ...contentFlags(),
    },
    {
        sequelize,
        modelName: 'Opportunity',
        tableName: 'opportunities',
        timestamps: true,
        underscored: true,
        indexes: [
            { unique: true, fields: ['slug'] },
            { fields: ['type', 'is_published', 'is_active'] },
            { fields: ['deadline'] },
        ],
    },
);

class Promotion extends Model {}

Promotion.init(
    {
        id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
        title: { type: DataTypes.STRING(180), allowNull: false },
        slug: { type: DataTypes.STRING(200), allowNull: false, unique: true },
        description: { type: DataTypes.TEXT, allowNull: false },
        offerDetails: { type: DataTypes.STRING(500), allowNull: true },
        termsAndConditions: { type: DataTypes.TEXT, allowNull: true },
        startsAt: { type: DataTypes.DATE, allowNull: false },
        endsAt: { type: DataTypes.DATE, allowNull: true },
        bannerUrl: { type: DataTypes.STRING(2048), allowNull: true },
        ...contentFlags(),
    },
    {
        sequelize,
        modelName: 'Promotion',
        tableName: 'promotions',
        timestamps: true,
        underscored: true,
        indexes: [
            { unique: true, fields: ['slug'] },
            { fields: ['is_published', 'is_active', 'starts_at', 'ends_at'] },
        ],
    },
);

class BlogCategory extends Model {}

BlogCategory.init(
    {
        id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
        name: { type: DataTypes.STRING(120), allowNull: false },
        slug: { type: DataTypes.STRING(140), allowNull: false, unique: true },
        description: { type: DataTypes.TEXT, allowNull: true },
        isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
        sortOrder: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    },
    { sequelize, modelName: 'BlogCategory', tableName: 'blog_categories', timestamps: true, underscored: true },
);

class BlogPost extends Model {}

BlogPost.init(
    {
        id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
        categoryId: { type: DataTypes.UUID, allowNull: false },
        title: { type: DataTypes.STRING(220), allowNull: false },
        slug: { type: DataTypes.STRING(240), allowNull: false, unique: true },
        excerpt: { type: DataTypes.STRING(500), allowNull: false },
        content: { type: DataTypes.TEXT('long'), allowNull: false },
        tags: { type: DataTypes.JSON, allowNull: false, defaultValue: [] },
        featuredImageUrl: { type: DataTypes.STRING(2048), allowNull: true },
        seoTitle: { type: DataTypes.STRING(180), allowNull: true },
        seoDescription: { type: DataTypes.STRING(320), allowNull: true },
        isPublished: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
        isFeatured: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
        isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
        publishedAt: { type: DataTypes.DATE, allowNull: true },
        archivedAt: { type: DataTypes.DATE, allowNull: true },
    },
    {
        sequelize,
        modelName: 'BlogPost',
        tableName: 'blog_posts',
        timestamps: true,
        underscored: true,
        indexes: [
            { unique: true, fields: ['slug'] },
            { fields: ['category_id', 'is_published', 'is_active'] },
        ],
    },
);

class FAQCategory extends Model {}

FAQCategory.init(
    {
        id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
        name: { type: DataTypes.STRING(120), allowNull: false },
        slug: { type: DataTypes.STRING(140), allowNull: false, unique: true },
        description: { type: DataTypes.TEXT, allowNull: true },
        sortOrder: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
        isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    },
    { sequelize, modelName: 'FAQCategory', tableName: 'faq_categories', timestamps: true, underscored: true },
);

class FAQ extends Model {}

FAQ.init(
    {
        id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
        categoryId: { type: DataTypes.UUID, allowNull: false },
        question: { type: DataTypes.STRING(500), allowNull: false },
        slug: { type: DataTypes.STRING(220), allowNull: false, unique: true },
        answer: { type: DataTypes.TEXT, allowNull: false },
        sortOrder: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
        isPublished: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
        isFeatured: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
        isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
        publishedAt: { type: DataTypes.DATE, allowNull: true },
        archivedAt: { type: DataTypes.DATE, allowNull: true },
    },
    {
        sequelize,
        modelName: 'FAQ',
        tableName: 'faqs',
        timestamps: true,
        underscored: true,
        indexes: [{ fields: ['category_id', 'is_published', 'is_active', 'sort_order'] }],
    },
);

class Testimonial extends Model {}

Testimonial.init(
    {
        id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
        customerName: { type: DataTypes.STRING(160), allowNull: false },
        slug: { type: DataTypes.STRING(220), allowNull: false, unique: true },
        displayName: { type: DataTypes.STRING(160), allowNull: true },
        serviceName: { type: DataTypes.STRING(180), allowNull: true },
        quote: { type: DataTypes.TEXT, allowNull: false },
        rating: { type: DataTypes.INTEGER, allowNull: true },
        imageUrl: { type: DataTypes.STRING(2048), allowNull: true },
        isApproved: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
        isPublished: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
        isFeatured: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
        isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
        sortOrder: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
        publishedAt: { type: DataTypes.DATE, allowNull: true },
        archivedAt: { type: DataTypes.DATE, allowNull: true },
    },
    {
        sequelize,
        modelName: 'Testimonial',
        tableName: 'testimonials',
        timestamps: true,
        underscored: true,
        indexes: [{ fields: ['is_approved', 'is_published', 'is_active'] }],
    },
);

class Page extends Model {}

Page.init(
    {
        id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
        title: { type: DataTypes.STRING(180), allowNull: false },
        slug: { type: DataTypes.STRING(200), allowNull: false, unique: true },
        summary: { type: DataTypes.STRING(500), allowNull: true },
        content: { type: DataTypes.TEXT('long'), allowNull: false },
        sections: { type: DataTypes.JSON, allowNull: false, defaultValue: [] },
        seoTitle: { type: DataTypes.STRING(180), allowNull: true },
        seoDescription: { type: DataTypes.STRING(320), allowNull: true },
        isPublished: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
        isFeatured: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
        isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
        sortOrder: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
        publishedAt: { type: DataTypes.DATE, allowNull: true },
        archivedAt: { type: DataTypes.DATE, allowNull: true },
    },
    { sequelize, modelName: 'Page', tableName: 'pages', timestamps: true, underscored: true },
);

class Banner extends Model {}

Banner.init(
    {
        id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
        title: { type: DataTypes.STRING(180), allowNull: false },
        slug: { type: DataTypes.STRING(200), allowNull: false, unique: true },
        subtitle: { type: DataTypes.STRING(500), allowNull: true },
        imageUrl: { type: DataTypes.STRING(2048), allowNull: false },
        linkUrl: { type: DataTypes.STRING(2048), allowNull: true },
        placement: {
            type: DataTypes.ENUM('HOMEPAGE_HERO', 'HOMEPAGE_PROMOTION', 'GENERAL'),
            allowNull: false,
            defaultValue: 'GENERAL',
        },
        startsAt: { type: DataTypes.DATE, allowNull: true },
        endsAt: { type: DataTypes.DATE, allowNull: true },
        isPublished: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
        isFeatured: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
        isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
        sortOrder: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
        publishedAt: { type: DataTypes.DATE, allowNull: true },
        archivedAt: { type: DataTypes.DATE, allowNull: true },
    },
    { sequelize, modelName: 'Banner', tableName: 'banners', timestamps: true, underscored: true },
);

BlogPost.belongsTo(BlogCategory, { foreignKey: 'categoryId', as: 'category', onDelete: 'RESTRICT' });
BlogCategory.hasMany(BlogPost, { foreignKey: 'categoryId', as: 'posts' });
FAQ.belongsTo(FAQCategory, { foreignKey: 'categoryId', as: 'category', onDelete: 'RESTRICT' });
FAQCategory.hasMany(FAQ, { foreignKey: 'categoryId', as: 'faqs' });

export {
    Banner,
    BlogCategory,
    BlogPost,
    Destination,
    FAQ,
    FAQCategory,
    Opportunity,
    Page,
    Promotion,
    Service,
    ServiceCategory,
    Testimonial,
};
