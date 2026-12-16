import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import test from 'node:test';

process.env.JWT_SECRET = 'test-secret-for-swiftlux-customer-portal-32-bytes';

const [
    { default: app },
    { Customer },
    { User },
    { Enquiry },
    { ServiceRequest },
    { AuditLog },
    { envConfig },
    customerAuthMigration,
    jwtUtils,
] = await Promise.all([
    import('../src/app.js'),
    import('../src/models/customers.models.js'),
    import('../src/models/auth.models.js'),
    import('../src/models/enquiries.models.js'),
    import('../src/models/reservations.models.js'),
    import('../src/models/operations.models.js'),
    import('../src/config/constant.js'),
    import('../src/database/migrations/20261214120000-add-customer-authentication.js'),
    import('../src/utils/jwt.js'),
]);

test('customers can create an account without email verification, sign in, and retrieve only their own portal data', async () => {
    const originals = {
        customerUnscoped: Customer.unscoped,
        customerFindByPk: Customer.findByPk,
        customerCreate: Customer.create,
        userFindByPk: User.findByPk,
        enquiryFindAll: Enquiry.findAll,
        requestFindAll: ServiceRequest.findAll,
        auditCreate: AuditLog.create,
        apiKey: envConfig.RESEND_API_KEY,
        emailFrom: envConfig.EMAIL_FROM,
        appBaseUrl: envConfig.APP_BASE_URL,
        fetch: globalThis.fetch,
    };
    const customer = {
        id: 'customer-portal-id',
        firstName: 'Ada',
        lastName: 'Lovelace',
        email: 'ada@example.com',
        phone: null,
        passwordHash: null,
        emailVerifiedAt: null,
        emailVerificationTokenHash: null,
        emailVerificationExpiresAt: null,
        async update(values) {
            Object.assign(this, values);
            return this;
        },
    };
    let emailDeliveryCalls = 0;
    let enquiryWhere;
    let requestWhere;

    Customer.unscoped = () => ({
        async findOne({ where }) {
            if (where.email) return where.email === customer.email ? customer : null;
            if (where.emailVerificationTokenHash) {
                return where.emailVerificationTokenHash === customer.emailVerificationTokenHash
                    && customer.emailVerificationExpiresAt > new Date()
                    ? customer
                    : null;
            }
            return null;
        },
    });
    Customer.create = async (values) => {
        Object.assign(customer, values);
        return customer;
    };
    Customer.findByPk = async (id) => id === customer.id ? {
        id: customer.id,
        firstName: customer.firstName,
        lastName: customer.lastName,
        email: customer.email,
        phone: customer.phone,
        emailVerifiedAt: customer.emailVerifiedAt,
        async update(values) {
            Object.assign(this, values);
            Object.assign(customer, values);
        },
    } : null;
    User.findByPk = async () => null;
    Enquiry.findAll = async ({ where }) => {
        enquiryWhere = where;
        return [{ id: 'enquiry-id', reference: 'ENQ-2026-123456789ABC' }];
    };
    ServiceRequest.findAll = async ({ where }) => {
        requestWhere = where;
        return [{ id: 'request-id', reference: 'SR-2026-123456789ABC' }];
    };
    AuditLog.create = async () => ({ id: 'audit-id' });
    envConfig.RESEND_API_KEY = 're_test_key';
    envConfig.EMAIL_FROM = 'SwiftLux <noreply@example.com>';
    envConfig.APP_BASE_URL = 'http://localhost:5173';
    globalThis.fetch = async (url, options) => {
        if (String(url).startsWith('https://api.resend.com/')) {
            emailDeliveryCalls += 1;
            return new Response(JSON.stringify({ id: 'email-test-id' }), {
                status: 200,
                headers: { 'content-type': 'application/json' },
            });
        }
        return originals.fetch(url, options);
    };

    const server = createServer(app);
    try {
        await new Promise((resolve, reject) => {
            server.once('error', reject);
            server.listen(0, '127.0.0.1', resolve);
        });
        const baseUrl = `http://127.0.0.1:${server.address().port}/api/v1`;
        const register = await fetch(`${baseUrl}/customer-auth/register`, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
                firstName: customer.firstName,
                lastName: customer.lastName,
                email: customer.email,
                password: 'a-strong-customer-password',
            }),
        });
        assert.equal(register.status, 201);
        assert.equal(emailDeliveryCalls, 0);
        assert.match(customer.passwordHash, /^\$2[aby]\$/);
        assert.equal(customer.emailVerifiedAt, null);
        const registrationSession = await register.json();
        assert.equal(jwtUtils.verifyCustomerAccessToken(registrationSession.accessToken).userId, customer.id);

        const login = await fetch(`${baseUrl}/customer-auth/login`, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ email: customer.email, password: 'a-strong-customer-password' }),
        });
        assert.equal(login.status, 200);
        const session = await login.json();
        assert.equal(jwtUtils.verifyCustomerAccessToken(session.accessToken).userId, customer.id);
        assert.equal(session.customer.passwordHash, undefined);

        const dashboard = await fetch(`${baseUrl}/customer-portal/dashboard`, {
            headers: { authorization: `Bearer ${session.accessToken}` },
        });
        assert.equal(dashboard.status, 200);
        assert.deepEqual(enquiryWhere, { customerId: customer.id });
        assert.deepEqual(requestWhere, { customerId: customer.id });
        assert.equal((await dashboard.json()).data.customer.passwordHash, undefined);

        const staffRoute = await fetch(`${baseUrl}/admin/dashboard`, {
            headers: { authorization: `Bearer ${session.accessToken}` },
        });
        assert.equal(staffRoute.status, 401);

        assert.throws(() => jwtUtils.verifyCustomerAccessToken(jwtUtils.signAccessToken('staff-id')));
    } finally {
        Customer.unscoped = originals.customerUnscoped;
        Customer.findByPk = originals.customerFindByPk;
        Customer.create = originals.customerCreate;
        User.findByPk = originals.userFindByPk;
        Enquiry.findAll = originals.enquiryFindAll;
        ServiceRequest.findAll = originals.requestFindAll;
        AuditLog.create = originals.auditCreate;
        envConfig.RESEND_API_KEY = originals.apiKey;
        envConfig.EMAIL_FROM = originals.emailFrom;
        envConfig.APP_BASE_URL = originals.appBaseUrl;
        globalThis.fetch = originals.fetch;
        await new Promise((resolve, reject) => {
            server.close((error) => error ? reject(error) : resolve());
        });
    }
});

test('customer credentials and token hashes are excluded from normal customer records', async () => {
    const hidden = Customer.options.defaultScope.attributes.exclude;
    assert.ok(hidden.includes('passwordHash'));
    assert.ok(hidden.includes('passwordResetTokenHash'));
    assert.ok(hidden.includes('emailVerificationTokenHash'));
});

test('customer authentication migration adds and removes account and token fields', async () => {
    const added = [];
    const addedIndexes = [];
    const removed = [];
    const removedIndexes = [];
    await customerAuthMigration.up({
        async addColumn(...args) { added.push(args); },
        async addIndex(...args) { addedIndexes.push(args); },
    });
    await customerAuthMigration.down({
        async removeColumn(...args) { removed.push(args); },
        async removeIndex(...args) { removedIndexes.push(args); },
    });
    assert.equal(added.length, 6);
    assert.equal(added.every(([table]) => table === 'customers'), true);
    assert.equal(addedIndexes.length, 2);
    assert.equal(removed.length, 6);
    assert.equal(removed.every(([table]) => table === 'customers'), true);
    assert.equal(removedIndexes.length, 2);
});
