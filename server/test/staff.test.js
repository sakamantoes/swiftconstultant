import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import test from 'node:test';

process.env.JWT_SECRET = 'test-secret-for-swiftlux-staff-at-least-32-bytes';

const [{ default: app }, { User }, { signAccessToken }] = await Promise.all([
    import('../src/app.js'),
    import('../src/models/auth.models.js'),
    import('../src/utils/jwt.js'),
]);

test('staff management requires roles and prevents privilege leaks and lockout', async () => {
    const originals = {
        findByPk: User.findByPk,
        findAndCountAll: User.findAndCountAll,
        create: User.create,
        count: User.count,
        update: User.prototype.update,
    };
    const superAdminId = 'c4a76075-6d66-4b0d-8670-cb743c7cc2cc';
    const staffTokenId = '974e3be0-03b6-44d7-8a5e-b135470c3e9a';
    let activeRole = 'SUPER_ADMIN';
    let createdData;
    let countActiveSuperAdmins = 1;
    let staffRecord = {
        id: superAdminId,
        firstName: 'First',
        lastName: 'Admin',
        email: 'admin@example.com',
        phone: null,
        role: 'SUPER_ADMIN',
        isActive: true,
        passwordHash: 'secret-hash',
        async update(values) {
            Object.assign(this, values);
        },
    };
    User.findByPk = async (id) => {
        if (id === staffTokenId) {
            return {
                id,
                firstName: 'Staff',
                lastName: 'Admin',
                email: 'staff@example.com',
                role: activeRole,
                isActive: true,
            };
        }
        return staffRecord;
    };
    User.findAndCountAll = async () => ({ count: 1, rows: [staffRecord] });
    User.create = async (data) => {
        createdData = data;
        return User.build(data);
    };
    User.count = async () => countActiveSuperAdmins;

    const server = createServer(app);

    try {
        await new Promise((resolve, reject) => {
            server.once('error', reject);
            server.listen(0, '127.0.0.1', resolve);
        });
        const baseUrl = `http://127.0.0.1:${server.address().port}/api/v1/admin/staff`;
        const token = signAccessToken(staffTokenId);
        const send = (path, options = {}) => fetch(`${baseUrl}${path}`, {
            ...options,
            headers: {
                ...(options.body ? { 'content-type': 'application/json' } : {}),
                ...(options.headers ?? {}),
            },
        });

        const unauthorized = await send('/');
        assert.equal(unauthorized.status, 401);

        const headers = { authorization: `Bearer ${token}` };
        const createResponse = await send('/', {
            method: 'POST',
            headers,
            body: JSON.stringify({
                firstName: 'New',
                lastName: 'Staff',
                email: 'new.staff@example.com',
                password: 'strong-staff-password',
                role: 'CONTENT_MANAGER',
            }),
        });
        assert.equal(createResponse.status, 201);
        assert.equal(createdData.role, 'CONTENT_MANAGER');
        assert.notEqual(createdData.passwordHash, 'strong-staff-password');
        const createdBody = await createResponse.json();
        assert.equal(createdBody.data.passwordHash, undefined);

        activeRole = 'CUSTOMER_SUPPORT';
        const forbidden = await send('/', {
            method: 'POST',
            headers: { authorization: `Bearer ${signAccessToken(staffTokenId)}` },
            body: JSON.stringify({
                firstName: 'New',
                lastName: 'Admin',
                email: 'another@example.com',
                password: 'strong-staff-password',
                role: 'SUPER_ADMIN',
            }),
        });
        assert.equal(forbidden.status, 403);

        activeRole = 'SUPER_ADMIN';
        const lastAdminResponse = await send(`/${superAdminId}`, {
            method: 'PATCH',
            headers,
            body: JSON.stringify({ isActive: false }),
        });
        assert.equal(lastAdminResponse.status, 409);

        countActiveSuperAdmins = 2;
        const selfDeactivation = await send(`/${staffTokenId}`, {
            method: 'PATCH',
            headers,
            body: JSON.stringify({ isActive: false }),
        });
        assert.equal(selfDeactivation.status, 400);

        const validationFailure = await send('/', {
            method: 'POST',
            headers,
            body: JSON.stringify({
                firstName: 'New',
                lastName: 'Staff',
                email: 'not-an-email',
                password: 'strong-staff-password',
            }),
        });
        assert.equal(validationFailure.status, 400);
    } finally {
        User.findByPk = originals.findByPk;
        User.findAndCountAll = originals.findAndCountAll;
        User.create = originals.create;
        User.count = originals.count;
        User.prototype.update = originals.update;
        await new Promise((resolve, reject) => {
            server.close((error) => error ? reject(error) : resolve());
        });
    }
});
