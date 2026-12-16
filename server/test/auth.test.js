import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import test from 'node:test';

process.env.JWT_SECRET = 'test-secret-for-swiftlux-auth-at-least-32-bytes';

const [{ default: app }, { User }, passwordUtils, jwtUtils, authMiddleware, { STAFF_ROLES }, roleMigration] =
    await Promise.all([
        import('../src/app.js'),
        import('../src/models/auth.models.js'),
        import('../src/utils/password.js'),
        import('../src/utils/jwt.js'),
        import('../src/middlewares/auth.middleware.js'),
        import('../src/constants/roles.js'),
        import('../src/database/migrations/20261211100000-add-staff-role.js'),
    ]);

test('admin login route validates credentials and returns a staff token', async () => {
    const originalFindOne = User.findOne;
    const passwordHash = await passwordUtils.hashPassword('correct-password-123');
    let updatedLoginAt;
    let findOneCalls = 0;

    const activeAdmin = {
        id: 'admin-id',
        firstName: 'Swift',
        lastName: 'Admin',
        email: 'admin@example.com',
        role: 'SUPER_ADMIN',
        isActive: true,
        passwordHash,
        async update(values) {
            updatedLoginAt = values.lastLoginAt;
        },
    };

    User.findOne = async ({ where }) => {
        findOneCalls += 1;
        if (where.email === 'inactive@example.com') {
            return { ...activeAdmin, email: where.email, isActive: false };
        }
        if (where.email === 'admin@example.com') {
            return activeAdmin;
        }
        return null;
    };

    const server = createServer(app);

    try {
        await new Promise((resolve, reject) => {
            server.once('error', reject);
            server.listen(0, '127.0.0.1', resolve);
        });

        const address = server.address();
        const baseUrl = `http://127.0.0.1:${address.port}/api/v1/auth/login`;
        const sendLogin = (body) => fetch(baseUrl, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(body),
        });

        const invalidInput = await sendLogin({
            email: 'not-an-email',
            password: '',
            role: 'SUPER_ADMIN',
        });
        assert.equal(invalidInput.status, 400);
        assert.equal(findOneCalls, 0);

        const unknownAccount = await sendLogin({
            email: 'missing@example.com',
            password: 'correct-password-123',
        });
        assert.equal(unknownAccount.status, 401);
        assert.deepEqual(await unknownAccount.json(), { message: 'Invalid email or password.' });

        const wrongPassword = await sendLogin({
            email: 'admin@example.com',
            password: 'incorrect-password',
        });
        assert.equal(wrongPassword.status, 401);
        assert.deepEqual(await wrongPassword.json(), { message: 'Invalid email or password.' });

        const inactiveAccount = await sendLogin({
            email: 'inactive@example.com',
            password: 'correct-password-123',
        });
        assert.equal(inactiveAccount.status, 401);
        assert.deepEqual(await inactiveAccount.json(), { message: 'Invalid email or password.' });

        const response = await sendLogin({
            email: ' ADMIN@EXAMPLE.COM ',
            password: 'correct-password-123',
        });
        assert.equal(response.status, 200);
        const body = await response.json();
        assert.equal(body.tokenType, 'Bearer');
        assert.equal(body.user.role, 'SUPER_ADMIN');
        assert.equal(body.user.passwordHash, undefined);
        assert.equal(jwtUtils.verifyAccessToken(body.accessToken).userId, 'admin-id');
        assert.ok(updatedLoginAt instanceof Date);
    } finally {
        User.findOne = originalFindOne;
        await new Promise((resolve, reject) => {
            server.close((error) => error ? reject(error) : resolve());
        });
    }
});

test('authentication middleware resolves active users and role checks protect routes', async () => {
    const originalFindByPk = User.findByPk;
    const token = jwtUtils.signAccessToken('staff-id');
    let userStatus = 200;
    let userRole = 'SUPER_ADMIN';
    User.findByPk = async () => userStatus === 200
        ? {
            id: 'staff-id',
            firstName: 'Staff',
            lastName: 'Member',
            email: 'staff@example.com',
            role: userRole,
            isActive: true,
        }
        : null;

    const makeResponse = () => ({
        statusCode: 200,
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(body) {
            this.body = body;
            return this;
        },
    });

    try {
        const req = { get: () => `Bearer ${token}` };
        const res = makeResponse();
        let nextCalled = false;
        await authMiddleware.authenticate(req, res, () => {
            nextCalled = true;
        });
        assert.equal(nextCalled, true);
        assert.equal(req.user.role, 'SUPER_ADMIN');

        nextCalled = false;
        authMiddleware.authorizeRoles('SUPER_ADMIN', 'ADMIN')(req, res, () => {
            nextCalled = true;
        });
        assert.equal(nextCalled, true);

        userRole = 'CONTENT_MANAGER';
        const refreshedReq = { get: () => `Bearer ${token}` };
        await authMiddleware.authenticate(refreshedReq, res, () => {});
        const forbiddenResponse = makeResponse();
        authMiddleware.authorizeRoles('SUPER_ADMIN')(refreshedReq, forbiddenResponse, () => {
            assert.fail('A user with a different role must not pass authorization.');
        });
        assert.equal(forbiddenResponse.statusCode, 403);

        const missingTokenResponse = makeResponse();
        await authMiddleware.authenticate({ get: () => undefined }, missingTokenResponse, () => {
            assert.fail('Authentication must reject missing tokens.');
        });
        assert.equal(missingTokenResponse.statusCode, 401);

        userStatus = 401;
        const inactiveResponse = makeResponse();
        await authMiddleware.authenticate(req, inactiveResponse, () => {
            assert.fail('Authentication must reject missing or inactive users.');
        });
        assert.equal(inactiveResponse.statusCode, 401);
    } finally {
        User.findByPk = originalFindByPk;
    }
});

test('staff role model and migration use the same allowed roles', async () => {
    assert.deepEqual(User.rawAttributes.role.values, STAFF_ROLES);
    assert.equal(User.rawAttributes.role.defaultValue, 'CUSTOMER_SUPPORT');
    assert.equal(User.rawAttributes.role.allowNull, false);

    let addedColumn;
    let removedColumn;
    await roleMigration.up({
        async addColumn(...args) {
            addedColumn = args;
        },
    });
    assert.equal(addedColumn[0], 'users');
    assert.equal(addedColumn[1], 'role');
    assert.deepEqual(addedColumn[2].type.values, STAFF_ROLES);
    assert.equal(addedColumn[2].defaultValue, 'CUSTOMER_SUPPORT');

    await roleMigration.down({
        async removeColumn(...args) {
            removedColumn = args;
        },
    });
    assert.deepEqual(removedColumn, ['users', 'role']);
});
