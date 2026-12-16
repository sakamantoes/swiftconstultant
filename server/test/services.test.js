import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import test from 'node:test';
import { UniqueConstraintError } from 'sequelize';

process.env.JWT_SECRET = 'test-secret-for-swiftlux-services-at-least-32-bytes';

const [
    { default: app },
    { User },
    { Service, ServiceCategory },
    { signAccessToken },
    serviceMigration,
] = await Promise.all([
    import('../src/app.js'),
    import('../src/models/auth.models.js'),
    import('../src/models/content.models.js'),
    import('../src/utils/jwt.js'),
    import('../src/database/migrations/20261211120000-create-service-catalog.js'),
]);

test('public service catalog only queries published services and admin routes manage content', async () => {
    const originals = {
        userFindByPk: User.findByPk,
        serviceFindAndCountAll: Service.findAndCountAll,
        serviceFindOne: Service.findOne,
        serviceFindByPk: Service.findByPk,
        serviceCreate: Service.create,
        categoryFindAll: ServiceCategory.findAll,
        categoryFindByPk: ServiceCategory.findByPk,
        categoryCreate: ServiceCategory.create,
    };

    const categoryId = 'c4a76075-6d66-4b0d-8670-cb743c7cc2cc';
    const serviceId = 'd52a20e7-9e93-4748-8ff3-0bf10f1ebaf8';
    let activeRole = 'CONTENT_MANAGER';
    let serviceListOptions;
    let categoryListOptions;
    let createdService;
    let createdCategory;
    let serviceUpdate;
    let categoryUpdate;
    let detailOptions;

    User.findByPk = async () => ({
        id: 'staff-id',
        firstName: 'Content',
        lastName: 'Manager',
        email: 'manager@example.com',
        role: activeRole,
        isActive: true,
    });
    Service.findAndCountAll = async (options) => {
        serviceListOptions = options;
        return { count: 7, rows: [{ id: serviceId, slug: 'visit-visa' }] };
    };
    Service.findOne = async (options) => {
        detailOptions = options;
        return { id: serviceId, slug: 'visit-visa', isPublished: true };
    };
    Service.findByPk = async () => ({
        id: serviceId,
        categoryId,
        isActive: true,
        isPublished: false,
        publishedAt: null,
        async update(values) {
            serviceUpdate = values;
            Object.assign(this, values);
        },
    });
    Service.create = async (values) => {
        createdService = values;
        return { id: serviceId, ...values };
    };
    ServiceCategory.findAll = async (options) => {
        categoryListOptions = options;
        return [{ id: categoryId, slug: 'visa-consultancy' }];
    };
    ServiceCategory.findByPk = async (id) => ({
        id,
        isActive: id === categoryId,
        async update(values) {
            categoryUpdate = values;
            Object.assign(this, values);
        },
    });
    ServiceCategory.create = async (values) => {
        createdCategory = values;
        return { id: categoryId, ...values };
    };

    const server = createServer(app);

    try {
        await new Promise((resolve, reject) => {
            server.once('error', reject);
            server.listen(0, '127.0.0.1', resolve);
        });

        const baseUrl = `http://127.0.0.1:${server.address().port}`;
        const token = signAccessToken('staff-id');
        const send = (path, options = {}) => fetch(`${baseUrl}${path}`, {
            ...options,
            headers: {
                ...(options.body ? { 'content-type': 'application/json' } : {}),
                ...(options.headers ?? {}),
            },
        });

        const publicCategories = await send('/api/v1/services/categories');
        assert.equal(publicCategories.status, 200);
        assert.equal(categoryListOptions.where.isActive, true);

        const publicList = await send(
            '/api/v1/services?search=visa&category=visa-consultancy&featured=true&page=2&limit=5',
        );
        assert.equal(publicList.status, 200);
        const publicListBody = await publicList.json();
        assert.equal(publicListBody.pagination.totalItems, 7);
        assert.equal(publicListBody.pagination.page, 2);
        assert.equal(serviceListOptions.where.isPublished, true);
        assert.equal(serviceListOptions.where.isActive, true);
        assert.equal(serviceListOptions.where.isFeatured, true);
        assert.equal(serviceListOptions.limit, 5);
        assert.equal(serviceListOptions.offset, 5);
        assert.equal(serviceListOptions.include[0].where.slug, 'visa-consultancy');

        const publicDetail = await send('/api/v1/services/visit-visa');
        assert.equal(publicDetail.status, 200);
        assert.equal(detailOptions.where.isPublished, true);
        assert.equal(detailOptions.where.isActive, true);
        assert.equal(detailOptions.where.slug, 'visit-visa');

        const unauthorized = await send('/api/v1/admin/services');
        assert.equal(unauthorized.status, 401);

        const adminHeaders = { authorization: `Bearer ${token}` };
        const categoryResponse = await send('/api/v1/admin/services/categories', {
            method: 'POST',
            headers: adminHeaders,
            body: JSON.stringify({ name: 'Visa Consultancy', slug: 'Visa Consultancy' }),
        });
        assert.equal(categoryResponse.status, 201);
        assert.equal(createdCategory.slug, 'visa-consultancy');

        const createResponse = await send('/api/v1/admin/services', {
            method: 'POST',
            headers: adminHeaders,
            body: JSON.stringify({
                categoryId,
                name: 'Visit Visa',
                slug: 'Visit Visa',
                description: 'Guidance for visitor visa applications.',
                isPublished: true,
            }),
        });
        assert.equal(createResponse.status, 201);
        assert.equal(createdService.slug, 'visit-visa');
        assert.ok(createdService.publishedAt instanceof Date);
        assert.deepEqual(createdService.benefits, []);

        const invalidService = await send('/api/v1/admin/services', {
            method: 'POST',
            headers: adminHeaders,
            body: JSON.stringify({
                categoryId,
                name: 'Broken Service',
                slug: 'bad slug!',
                description: '',
            }),
        });
        assert.equal(invalidService.status, 400);

        const updateResponse = await send(`/api/v1/admin/services/${serviceId}`, {
            method: 'PATCH',
            headers: adminHeaders,
            body: JSON.stringify({ isPublished: true }),
        });
        assert.equal(updateResponse.status, 200);
        assert.ok(serviceUpdate.publishedAt instanceof Date);

        const archiveResponse = await send(`/api/v1/admin/services/${serviceId}`, {
            method: 'DELETE',
            headers: adminHeaders,
        });
        assert.equal(archiveResponse.status, 200);
        assert.equal(serviceUpdate.isActive, false);

        const archiveCategory = await send(`/api/v1/admin/services/categories/${categoryId}`, {
            method: 'DELETE',
            headers: adminHeaders,
        });
        assert.equal(archiveCategory.status, 200);
        assert.deepEqual(categoryUpdate, { isActive: false });

        activeRole = 'CUSTOMER_SUPPORT';
        const forbidden = await send('/api/v1/admin/services', {
            headers: { authorization: `Bearer ${signAccessToken('staff-id')}` },
        });
        assert.equal(forbidden.status, 403);
    } finally {
        User.findByPk = originals.userFindByPk;
        Service.findAndCountAll = originals.serviceFindAndCountAll;
        Service.findOne = originals.serviceFindOne;
        Service.findByPk = originals.serviceFindByPk;
        Service.create = originals.serviceCreate;
        ServiceCategory.findAll = originals.categoryFindAll;
        ServiceCategory.findByPk = originals.categoryFindByPk;
        ServiceCategory.create = originals.categoryCreate;
        await new Promise((resolve, reject) => {
            server.close((error) => error ? reject(error) : resolve());
        });
    }
});

test('service duplicate slugs return a conflict response', async () => {
    const originalUserFindByPk = User.findByPk;
    const originalCategoryFindByPk = ServiceCategory.findByPk;
    const originalServiceCreate = Service.create;
    User.findByPk = async () => ({
        id: 'staff-id',
        firstName: 'Content',
        lastName: 'Manager',
        email: 'manager@example.com',
        role: 'CONTENT_MANAGER',
        isActive: true,
    });
    ServiceCategory.findByPk = async () => ({ isActive: true });
    Service.create = async () => {
        throw new UniqueConstraintError({ message: 'Duplicate slug.' });
    };
    const server = createServer(app);

    try {
        await new Promise((resolve, reject) => {
            server.once('error', reject);
            server.listen(0, '127.0.0.1', resolve);
        });
        const response = await fetch(`http://127.0.0.1:${server.address().port}/api/v1/admin/services`, {
            method: 'POST',
            headers: {
                authorization: `Bearer ${signAccessToken('staff-id')}`,
                'content-type': 'application/json',
            },
            body: JSON.stringify({
                categoryId: 'c4a76075-6d66-4b0d-8670-cb743c7cc2cc',
                name: 'Visit Visa',
                slug: 'visit-visa',
                description: 'Guidance for visitor visa applications.',
            }),
        });
        assert.equal(response.status, 409);
        assert.deepEqual(await response.json(), {
            message: 'A service with this slug already exists.',
        });
    } finally {
        User.findByPk = originalUserFindByPk;
        ServiceCategory.findByPk = originalCategoryFindByPk;
        Service.create = originalServiceCreate;
        await new Promise((resolve, reject) => {
            server.close((error) => error ? reject(error) : resolve());
        });
    }
});

test('service catalog associations and migration preserve category references', async () => {
    assert.equal(Service.associations.category.target, ServiceCategory);
    assert.equal(ServiceCategory.associations.services.target, Service);

    const createdTables = [];
    const createdIndexes = [];
    const droppedTables = [];
    await serviceMigration.up({
        async createTable(...args) {
            createdTables.push(args);
        },
        async addIndex(...args) {
            createdIndexes.push(args);
        },
    });
    assert.deepEqual(createdTables.map(([name]) => name), ['service_categories', 'services']);
    assert.equal(createdTables[1][1].category_id.references.model, 'service_categories');
    assert.equal(createdTables[1][1].category_id.onDelete, 'RESTRICT');
    assert.equal(createdIndexes.length, 1);

    await serviceMigration.down({
        async dropTable(name) {
            droppedTables.push(name);
        },
    });
    assert.deepEqual(droppedTables, ['services', 'service_categories']);
});
