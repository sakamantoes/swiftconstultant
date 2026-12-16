import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import test from 'node:test';
import { UniqueConstraintError } from 'sequelize';

process.env.JWT_SECRET = 'test-secret-for-swiftlux-customers-at-least-32-bytes';

const [
    { default: app },
    { User },
    { Customer },
    { signAccessToken },
    { findOrCreateCustomer },
    customerMigration,
] = await Promise.all([
    import('../src/app.js'),
    import('../src/models/auth.models.js'),
    import('../src/models/customers.models.js'),
    import('../src/utils/jwt.js'),
    import('../src/services/customer.service.js'),
    import('../src/database/migrations/20261211110000-create-customers.js'),
]);

test('admin customer endpoints authenticate, authorize, validate, and manage profiles', async () => {
    const originalUserFindByPk = User.findByPk;
    const originalCustomerFindAndCountAll = Customer.findAndCountAll;
    const originalCustomerFindByPk = Customer.findByPk;
    const customerId = 'c4a76075-6d66-4b0d-8670-cb743c7cc2cc';
    const customer = {
        id: customerId,
        firstName: 'Ada',
        lastName: 'Lovelace',
        email: 'ada@example.com',
        phone: '+123456789',
        async update(values) {
            Object.assign(this, values);
        },
    };
    let activeRole = 'CUSTOMER_SUPPORT';
    let listOptions;
    let listCalls = 0;
    User.findByPk = async () => ({
        id: 'staff-id',
        firstName: 'Support',
        lastName: 'Staff',
        email: 'support@example.com',
        role: activeRole,
        isActive: true,
    });
    Customer.findAndCountAll = async (options) => {
        listCalls += 1;
        listOptions = options;
        return { count: 6, rows: [customer] };
    };
    Customer.findByPk = async (id) => id === customerId ? customer : null;

    const server = createServer(app);

    try {
        await new Promise((resolve, reject) => {
            server.once('error', reject);
            server.listen(0, '127.0.0.1', resolve);
        });

        const baseUrl = `http://127.0.0.1:${server.address().port}/api/v1/admin/customers`;
        const token = signAccessToken('staff-id');
        const send = (path = '', options = {}) => fetch(`${baseUrl}${path}`, {
            ...options,
            headers: {
                ...(options.body ? { 'content-type': 'application/json' } : {}),
                ...(options.headers ?? {}),
            },
        });

        const unauthorized = await send('/');
        assert.equal(unauthorized.status, 401);
        assert.equal(listCalls, 0);

        const forbiddenToken = signAccessToken('staff-id');
        activeRole = 'CONTENT_MANAGER';
        const forbidden = await send('/', { headers: { authorization: `Bearer ${forbiddenToken}` } });
        assert.equal(forbidden.status, 403);
        assert.equal(listCalls, 0);

        activeRole = 'CUSTOMER_SUPPORT';
        const queryToken = signAccessToken('staff-id');
        const response = await send('/?page=2&limit=5&search=ada', {
            headers: { authorization: `Bearer ${queryToken}` },
        });
        assert.equal(response.status, 200);
        const result = await response.json();
        assert.equal(result.data[0].email, 'ada@example.com');
        assert.deepEqual(result.pagination, {
            page: 2,
            limit: 5,
            totalItems: 6,
            totalPages: 2,
        });
        assert.equal(listOptions.offset, 5);
        assert.equal(listOptions.limit, 5);
        assert.equal(listOptions.where[Symbol.for('or')].length, 4);

        const invalidQuery = await send('/?limit=101', {
            headers: { authorization: `Bearer ${queryToken}` },
        });
        assert.equal(invalidQuery.status, 400);
        assert.equal(listCalls, 1);

        const invalidId = await send('/not-a-uuid', {
            headers: { authorization: `Bearer ${queryToken}` },
        });
        assert.equal(invalidId.status, 400);

        const missingCustomer = await send('/d52a20e7-9e93-4748-8ff3-0bf10f1ebaf8', {
            headers: { authorization: `Bearer ${queryToken}` },
        });
        assert.equal(missingCustomer.status, 404);

        const updateResponse = await send(`/${customerId}`, {
            method: 'PATCH',
            headers: { authorization: `Bearer ${queryToken}` },
            body: JSON.stringify({ email: 'ADA+updated@example.com' }),
        });
        assert.equal(updateResponse.status, 200);
        assert.equal((await updateResponse.json()).data.email, 'ada+updated@example.com');

        const emptyUpdate = await send(`/${customerId}`, {
            method: 'PATCH',
            headers: { authorization: `Bearer ${queryToken}` },
            body: JSON.stringify({}),
        });
        assert.equal(emptyUpdate.status, 400);
    } finally {
        User.findByPk = originalUserFindByPk;
        Customer.findAndCountAll = originalCustomerFindAndCountAll;
        Customer.findByPk = originalCustomerFindByPk;
        await new Promise((resolve, reject) => {
            server.close((error) => error ? reject(error) : resolve());
        });
    }
});

test('internal customer creation reuses normalized email and handles create races', async () => {
    const originalFindOne = Customer.findOne;
    const originalCreate = Customer.create;
    const existing = { id: 'existing-customer', email: 'ada@example.com' };
    const lookups = [];
    Customer.findOne = async ({ where }) => {
        lookups.push(where.email);
        return where.email === 'ada@example.com' ? existing : null;
    };
    Customer.create = async (details) => ({ ...details, id: 'new-customer' });

    try {
        const existingResult = await findOrCreateCustomer({
            firstName: 'Ada',
            lastName: 'Lovelace',
            email: ' ADA@EXAMPLE.COM ',
        });
        assert.equal(existingResult.customer, existing);
        assert.equal(existingResult.created, false);

        const newResult = await findOrCreateCustomer({
            firstName: 'Grace',
            lastName: 'Hopper',
            email: ' GRACE@EXAMPLE.COM ',
            phone: '+123456789',
        });
        assert.equal(newResult.created, true);
        assert.equal(newResult.customer.email, 'grace@example.com');
        assert.deepEqual(lookups, ['ada@example.com', 'grace@example.com']);

        await assert.rejects(findOrCreateCustomer({
            firstName: '',
            lastName: 'Hopper',
            email: 'not-an-email',
        }), { name: 'ZodError' });

        let createAttempt = 0;
        Customer.findOne = async () => {
            createAttempt += 1;
            return createAttempt === 1 ? null : existing;
        };
        Customer.create = async () => {
            throw new UniqueConstraintError({ message: 'Duplicate email.' });
        };
        const racedResult = await findOrCreateCustomer({
            firstName: 'Ada',
            lastName: 'Lovelace',
            email: 'ada@example.com',
        });
        assert.equal(racedResult.customer, existing);
        assert.equal(racedResult.created, false);
    } finally {
        Customer.findOne = originalFindOne;
        Customer.create = originalCreate;
    }
});

test('customer migration defines unique email and indexed phone fields', async () => {
    let createdTable;
    let createdIndex;
    let droppedTable;
    await customerMigration.up({
        async createTable(...args) {
            createdTable = args;
        },
        async addIndex(...args) {
            createdIndex = args;
        },
    });
    assert.equal(createdTable[0], 'customers');
    assert.equal(createdTable[1].email.unique, true);
    assert.equal(createdTable[1].phone.allowNull, true);
    assert.deepEqual(createdIndex, ['customers', ['phone'], { name: 'customers_phone_idx' }]);

    await customerMigration.down({
        async dropTable(name) {
            droppedTable = name;
        },
    });
    assert.equal(droppedTable, 'customers');
});
