import { DataTypes } from 'sequelize';

const timestamps = () => ({
    created_at: { type: DataTypes.DATE, allowNull: false },
    updated_at: { type: DataTypes.DATE, allowNull: false },
});
const id = () => ({ type: DataTypes.UUID, allowNull: false, primaryKey: true });
const publishFields = () => ({
    is_published: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    published_at: { type: DataTypes.DATE, allowNull: true },
    archived_at: { type: DataTypes.DATE, allowNull: true },
});

export async function up(queryInterface) {
    await queryInterface.createTable('blog_categories', {
        id: id(),
        name: { type: DataTypes.STRING(120), allowNull: false },
        slug: { type: DataTypes.STRING(140), allowNull: false, unique: true },
        description: { type: DataTypes.TEXT, allowNull: true },
        is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
        sort_order: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
        ...timestamps(),
    });

    await queryInterface.createTable('blog_posts', {
        id: id(),
        category_id: {
            type: DataTypes.UUID,
            allowNull: false,
            references: { model: 'blog_categories', key: 'id' },
            onUpdate: 'CASCADE',
            onDelete: 'RESTRICT',
        },
        title: { type: DataTypes.STRING(220), allowNull: false },
        slug: { type: DataTypes.STRING(240), allowNull: false, unique: true },
        excerpt: { type: DataTypes.STRING(500), allowNull: false },
        content: { type: DataTypes.TEXT('long'), allowNull: false },
        tags: { type: DataTypes.JSON, allowNull: false, defaultValue: [] },
        featured_image_url: { type: DataTypes.STRING(2048), allowNull: true },
        seo_title: { type: DataTypes.STRING(180), allowNull: true },
        seo_description: { type: DataTypes.STRING(320), allowNull: true },
        is_published: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
        is_featured: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
        is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
        published_at: { type: DataTypes.DATE, allowNull: true },
        archived_at: { type: DataTypes.DATE, allowNull: true },
        ...timestamps(),
    });
    await queryInterface.addIndex('blog_posts', ['category_id', 'is_published', 'is_active'], {
        name: 'blog_posts_category_public_idx',
    });

    await queryInterface.createTable('faq_categories', {
        id: id(),
        name: { type: DataTypes.STRING(120), allowNull: false },
        slug: { type: DataTypes.STRING(140), allowNull: false, unique: true },
        description: { type: DataTypes.TEXT, allowNull: true },
        sort_order: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
        is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
        ...timestamps(),
    });

    await queryInterface.createTable('faqs', {
        id: id(),
        category_id: {
            type: DataTypes.UUID,
            allowNull: false,
            references: { model: 'faq_categories', key: 'id' },
            onUpdate: 'CASCADE',
            onDelete: 'RESTRICT',
        },
        question: { type: DataTypes.STRING(500), allowNull: false },
        slug: { type: DataTypes.STRING(220), allowNull: false, unique: true },
        answer: { type: DataTypes.TEXT, allowNull: false },
        sort_order: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
        is_published: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
        is_featured: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
        is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
        published_at: { type: DataTypes.DATE, allowNull: true },
        archived_at: { type: DataTypes.DATE, allowNull: true },
        ...timestamps(),
    });
    await queryInterface.addIndex('faqs', ['category_id', 'is_published', 'is_active', 'sort_order'], {
        name: 'faqs_category_public_order_idx',
    });

    await queryInterface.createTable('testimonials', {
        id: id(),
        customer_name: { type: DataTypes.STRING(160), allowNull: false },
        slug: { type: DataTypes.STRING(220), allowNull: false, unique: true },
        display_name: { type: DataTypes.STRING(160), allowNull: true },
        service_name: { type: DataTypes.STRING(180), allowNull: true },
        quote: { type: DataTypes.TEXT, allowNull: false },
        rating: { type: DataTypes.INTEGER, allowNull: true },
        image_url: { type: DataTypes.STRING(2048), allowNull: true },
        is_approved: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
        is_published: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
        is_featured: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
        is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
        sort_order: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
        published_at: { type: DataTypes.DATE, allowNull: true },
        archived_at: { type: DataTypes.DATE, allowNull: true },
        ...timestamps(),
    });
    await queryInterface.addIndex('testimonials', ['is_approved', 'is_published', 'is_active'], {
        name: 'testimonials_public_status_idx',
    });

    await queryInterface.createTable('pages', {
        id: id(),
        title: { type: DataTypes.STRING(180), allowNull: false },
        slug: { type: DataTypes.STRING(200), allowNull: false, unique: true },
        summary: { type: DataTypes.STRING(500), allowNull: true },
        content: { type: DataTypes.TEXT('long'), allowNull: false },
        sections: { type: DataTypes.JSON, allowNull: false },
        seo_title: { type: DataTypes.STRING(180), allowNull: true },
        seo_description: { type: DataTypes.STRING(320), allowNull: true },
        is_featured: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
        sort_order: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
        ...publishFields(),
        ...timestamps(),
    });

    await queryInterface.createTable('banners', {
        id: id(),
        title: { type: DataTypes.STRING(180), allowNull: false },
        slug: { type: DataTypes.STRING(200), allowNull: false, unique: true },
        subtitle: { type: DataTypes.STRING(500), allowNull: true },
        image_url: { type: DataTypes.STRING(2048), allowNull: false },
        link_url: { type: DataTypes.STRING(2048), allowNull: true },
        placement: {
            type: DataTypes.ENUM('HOMEPAGE_HERO', 'HOMEPAGE_PROMOTION', 'GENERAL'),
            allowNull: false,
            defaultValue: 'GENERAL',
        },
        starts_at: { type: DataTypes.DATE, allowNull: true },
        ends_at: { type: DataTypes.DATE, allowNull: true },
        is_published: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
        is_featured: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
        is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
        sort_order: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
        published_at: { type: DataTypes.DATE, allowNull: true },
        archived_at: { type: DataTypes.DATE, allowNull: true },
        ...timestamps(),
    });
}

export async function down(queryInterface) {
    await queryInterface.dropTable('banners');
    await queryInterface.dropTable('pages');
    await queryInterface.dropTable('testimonials');
    await queryInterface.dropTable('faqs');
    await queryInterface.dropTable('faq_categories');
    await queryInterface.dropTable('blog_posts');
    await queryInterface.dropTable('blog_categories');
}
