import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import test from 'node:test';
import { Op } from 'sequelize';

process.env.JWT_SECRET = 'test-secret-for-swiftlux-cms-at-least-32-bytes';

const [
    { default: app },
    { User },
    { Banner, BlogCategory, BlogPost, Testimonial },
    { signAccessToken },
    migration,
] = await Promise.all([
    import('../src/app.js'),
    import('../src/models/auth.models.js'),
    import('../src/models/content.models.js'),
    import('../src/utils/jwt.js'),
    import('../src/database/migrations/20261211160000-create-cms-content.js'),
]);

async function startServer() {
    const server = createServer(app);
    await new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(0, '127.0.0.1', resolve);
    });
    return { server, baseUrl: `http://127.0.0.1:${server.address().port}` };
}

async function stopServer(server) {
    await new Promise((resolve, reject) => {
        server.close((error) => error ? reject(error) : resolve());
    });
}

test('public CMS listings enforce category, approval, and banner scheduling rules', async () => {
    const originals = {
        blogList: BlogPost.findAndCountAll,
        testimonialList: Testimonial.findAndCountAll,
        bannerList: Banner.findAndCountAll,
    };
    let blogOptions;
    let testimonialOptions;
    let bannerOptions;
    BlogPost.findAndCountAll = async (options) => {
        blogOptions = options;
        return { count: 0, rows: [] };
    };
    Testimonial.findAndCountAll = async (options) => {
        testimonialOptions = options;
        return { count: 0, rows: [] };
    };
    Banner.findAndCountAll = async (options) => {
        bannerOptions = options;
        return { count: 0, rows: [] };
    };

    const { server, baseUrl } = await startServer();
    try {
        const posts = await fetch(`${baseUrl}/api/v1/blog-posts?category=travel&featured=true`);
        assert.equal(posts.status, 200);
        assert.equal(blogOptions.where.isPublished, true);
        assert.equal(blogOptions.where.isActive, true);
        assert.equal(blogOptions.where.isFeatured, true);
        assert.equal(blogOptions.include[0].where.slug, 'travel');
        assert.equal(blogOptions.include[0].where.isActive, true);

        const testimonials = await fetch(`${baseUrl}/api/v1/testimonials`);
        assert.equal(testimonials.status, 200);
        assert.equal(testimonialOptions.where.isApproved, true);

        const banners = await fetch(`${baseUrl}/api/v1/banners?placement=HOMEPAGE_HERO`);
        assert.equal(banners.status, 200);
        assert.equal(bannerOptions.where.placement, 'HOMEPAGE_HERO');
        assert.equal(bannerOptions.where[Op.and].length, 2);
    } finally {
        BlogPost.findAndCountAll = originals.blogList;
        Testimonial.findAndCountAll = originals.testimonialList;
        Banner.findAndCountAll = originals.bannerList;
        await stopServer(server);
    }
});

test('content managers can publish CMS content and invalid banner periods are rejected', async () => {
    const originals = {
        userFindByPk: User.findByPk,
        categoryFindByPk: BlogCategory.findByPk,
        postCreate: BlogPost.create,
        bannerFindByPk: Banner.findByPk,
    };
    let postValues;
    let bannerUpdateCalled = false;
    User.findByPk = async () => ({
        id: 'staff-id',
        firstName: 'Content',
        lastName: 'Manager',
        email: 'manager@example.com',
        role: 'CONTENT_MANAGER',
        isActive: true,
    });
    BlogCategory.findByPk = async () => ({ id: 'category-id', isActive: true });
    BlogPost.create = async (values) => {
        postValues = values;
        return { id: 'post-id', ...values };
    };
    Banner.findByPk = async () => ({
        startsAt: new Date('2027-08-02T00:00:00.000Z'),
        endsAt: new Date('2027-08-10T00:00:00.000Z'),
        async update() {
            bannerUpdateCalled = true;
        },
    });

    const { server, baseUrl } = await startServer();
    try {
        const headers = {
            authorization: `Bearer ${signAccessToken('staff-id')}`,
            'content-type': 'application/json',
        };
        const response = await fetch(`${baseUrl}/api/v1/admin/blog-posts`, {
            method: 'POST',
            headers,
            body: JSON.stringify({
                categoryId: '00000000-0000-4000-8000-000000000001',
                title: 'Travel notes',
                slug: 'Travel Notes',
                excerpt: 'A short preview.',
                content: 'Full editorial content.',
                isPublished: true,
            }),
        });
        assert.equal(response.status, 201);
        assert.equal(postValues.slug, 'travel-notes');
        assert.deepEqual(postValues.tags, []);
        assert.ok(postValues.publishedAt instanceof Date);

        const invalidBanner = await fetch(`${baseUrl}/api/v1/admin/banners`, {
            method: 'POST',
            headers,
            body: JSON.stringify({
                title: 'Invalid schedule',
                slug: 'invalid-schedule',
                imageUrl: 'https://example.com/banner.jpg',
                startsAt: '2027-08-02T00:00:00.000Z',
                endsAt: '2027-08-01T00:00:00.000Z',
            }),
        });
        assert.equal(invalidBanner.status, 400);

        const invalidBannerUpdate = await fetch(
            `${baseUrl}/api/v1/admin/banners/00000000-0000-4000-8000-000000000001`,
            {
                method: 'PATCH',
                headers,
                body: JSON.stringify({ endsAt: '2027-08-01T00:00:00.000Z' }),
            },
        );
        assert.equal(invalidBannerUpdate.status, 400);
        assert.equal(bannerUpdateCalled, false);
    } finally {
        User.findByPk = originals.userFindByPk;
        BlogCategory.findByPk = originals.categoryFindByPk;
        BlogPost.create = originals.postCreate;
        Banner.findByPk = originals.bannerFindByPk;
        await stopServer(server);
    }
});

test('CMS migration creates all content tables and preserves category relationships', async () => {
    const tables = [];
    const indexes = [];
    await migration.up({
        async createTable(...args) {
            tables.push(args);
        },
        async addIndex(...args) {
            indexes.push(args);
        },
    });
    assert.deepEqual(tables.map(([name]) => name), [
        'blog_categories',
        'blog_posts',
        'faq_categories',
        'faqs',
        'testimonials',
        'pages',
        'banners',
    ]);
    const blogPosts = tables.find(([name]) => name === 'blog_posts')[1];
    const faqs = tables.find(([name]) => name === 'faqs')[1];
    assert.equal(blogPosts.slug.unique, true);
    assert.equal(blogPosts.category_id.references.model, 'blog_categories');
    assert.equal(blogPosts.category_id.onDelete, 'RESTRICT');
    assert.equal(faqs.category_id.references.model, 'faq_categories');
    assert.ok(indexes.some(([table]) => table === 'blog_posts'));
    assert.ok(indexes.some(([table]) => table === 'faqs'));

    const dropped = [];
    await migration.down({
        async dropTable(name) {
            dropped.push(name);
        },
    });
    assert.deepEqual(dropped, [
        'banners',
        'pages',
        'testimonials',
        'faqs',
        'faq_categories',
        'blog_posts',
        'blog_categories',
    ]);
});
