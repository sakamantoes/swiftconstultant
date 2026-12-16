import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import test from 'node:test';

process.env.JWT_SECRET = 'test-secret-for-swiftlux-operations-32-bytes';

const [
    { default: app },
    { User },
    { Customer },
    { Enquiry },
    { ServiceRequest },
    { AuditLog, ChatConversation, ChatMessage, Notification, SystemSetting },
    { sequelize },
    { initializeChat },
    { signAccessToken },
    migration,
] = await Promise.all([
    import('../src/app.js'),
    import('../src/models/auth.models.js'),
    import('../src/models/customers.models.js'),
    import('../src/models/enquiries.models.js'),
    import('../src/models/reservations.models.js'),
    import('../src/models/operations.models.js'),
    import('../src/config/db.js'),
    import('../src/realtime/chat.js'),
    import('../src/utils/jwt.js'),
    import('../src/database/migrations/20261211170000-create-operations-tables.js'),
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

test('public settings expose only entries explicitly marked public', async () => {
    const original = SystemSetting.findAll;
    let options;
    SystemSetting.findAll = async (value) => {
        options = value;
        return [{ key: 'site.name', value: 'TravelSwift' }];
    };
    const { server, baseUrl } = await startServer();
    try {
        const response = await fetch(`${baseUrl}/api/v1/settings`);
        assert.equal(response.status, 200);
        assert.equal(options.where.isPublic, true);
        assert.deepEqual(await response.json(), {
            data: [{ key: 'site.name', value: 'TravelSwift' }],
        });
    } finally {
        SystemSetting.findAll = original;
        await stopServer(server);
    }
});

test('staff can manage notifications and dashboard reports use aggregated counts', async () => {
    const originals = {
        userFindByPk: User.findByPk,
        userCount: User.count,
        customerCount: Customer.count,
        enquiryCount: Enquiry.count,
        requestCount: ServiceRequest.count,
        requestFindAll: ServiceRequest.findAll,
        notificationList: Notification.findAndCountAll,
        notificationCreate: Notification.create,
        auditCreate: AuditLog.create,
    };
    let notificationOptions;
    let notificationValues;
    User.findByPk = async () => ({
        id: 'staff-id',
        firstName: 'Admin',
        lastName: 'User',
        email: 'admin@example.com',
        role: 'ADMIN',
        isActive: true,
    });
    User.count = async () => 3;
    Customer.count = async () => 17;
    Enquiry.count = async () => 4;
    ServiceRequest.count = async () => 8;
    ServiceRequest.findAll = async () => [];
    Notification.findAndCountAll = async (options) => {
        notificationOptions = options;
        return { count: 0, rows: [] };
    };
    Notification.create = async (values) => {
        notificationValues = values;
        return { id: 'notification-id', ...values };
    };
    AuditLog.create = async () => ({ id: 'audit-id' });

    const { server, baseUrl } = await startServer();
    try {
        const headers = {
            authorization: `Bearer ${signAccessToken('staff-id')}`,
            'content-type': 'application/json',
        };
        const list = await fetch(`${baseUrl}/api/v1/notifications?unreadOnly=true`, { headers });
        assert.equal(list.status, 200);
        assert.equal(notificationOptions.where.userId, 'staff-id');
        assert.equal(notificationOptions.where.readAt, null);

        const notification = await fetch(`${baseUrl}/api/v1/admin/notifications`, {
            method: 'POST',
            headers,
            body: JSON.stringify({
                userId: '00000000-0000-4000-8000-000000000001',
                type: 'SYSTEM',
                title: 'Update',
                message: 'A new task is available.',
            }),
        });
        assert.equal(notification.status, 201);
        assert.equal(notificationValues.userId, '00000000-0000-4000-8000-000000000001');

        const dashboard = await fetch(`${baseUrl}/api/v1/admin/dashboard`, { headers });
        assert.equal(dashboard.status, 200);
        const body = await dashboard.json();
        assert.equal(body.data.customers, 17);
        assert.equal(body.data.activeStaff, 3);
        assert.equal(body.data.newEnquiries, 4);
        assert.equal(body.data.totalRequests, 8);
    } finally {
        User.findByPk = originals.userFindByPk;
        User.count = originals.userCount;
        Customer.count = originals.customerCount;
        Enquiry.count = originals.enquiryCount;
        ServiceRequest.count = originals.requestCount;
        ServiceRequest.findAll = originals.requestFindAll;
        Notification.findAndCountAll = originals.notificationList;
        Notification.create = originals.notificationCreate;
        AuditLog.create = originals.auditCreate;
        await stopServer(server);
    }
});

test('anonymous chat creation returns a conversation identifier and audits writes', async () => {
    const originals = {
        conversationCreate: ChatConversation.create,
        auditCreate: AuditLog.create,
    };
    let auditValues;
    ChatConversation.create = async (values) => ({
        id: '00000000-0000-4000-8000-000000000001',
        status: 'OPEN',
        ...values,
    });
    AuditLog.create = async (values) => {
        auditValues = values;
        return { id: 'audit-id' };
    };
    const { server, baseUrl } = await startServer();
    try {
        const response = await fetch(`${baseUrl}/api/v1/chat/conversations?private=ignored`, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ visitorName: 'Visitor' }),
        });
        assert.equal(response.status, 201);
        assert.equal((await response.json()).data.id, '00000000-0000-4000-8000-000000000001');
        await new Promise((resolve) => setImmediate(resolve));
        assert.equal(auditValues.actorId, null);
        assert.equal(auditValues.resourceType, 'chat/conversations');
        assert.equal(auditValues.requestPath, '/api/v1/chat/conversations');
        assert.equal(Object.hasOwn(auditValues, 'requestBody'), false);
    } finally {
        ChatConversation.create = originals.conversationCreate;
        AuditLog.create = originals.auditCreate;
        await stopServer(server);
    }
});

test('anonymous visitors can exchange persisted Socket.IO messages in their conversation', async () => {
    const conversation = await ChatConversation.create({ visitorName: 'Socket Visitor' });
    const server = createServer();
    const io = initializeChat(server);
    let client;
    try {
        await new Promise((resolve, reject) => {
            server.once('error', reject);
            server.listen(0, '127.0.0.1', resolve);
        });
        client = new WebSocket(`ws://127.0.0.1:${server.address().port}/socket.io/?EIO=4&transport=websocket`);
        const frames = [];
        const waitForFrame = (prefix) => new Promise((resolve, reject) => {
            const timeout = setTimeout(() => reject(new Error(`Timed out waiting for ${prefix} frame.`)), 5000);
            const onMessage = (event) => {
                const frame = event.data.toString();
                if (frame === '2') {
                    client.send('3');
                    return;
                }
                frames.push(frame);
                if (frame.startsWith(prefix)) {
                    clearTimeout(timeout);
                    client.removeEventListener('message', onMessage);
                    resolve(frame);
                }
            };
            client.addEventListener('message', onMessage);
        });

        await waitForFrame('0');
        client.send(`40${JSON.stringify({ conversationId: conversation.id })}`);
        await waitForFrame('40');
        client.send(`42${JSON.stringify(['chat:message', { message: 'Hello support.' }])}`);
        const messageFrame = await waitForFrame('42');
        const [event, payload] = JSON.parse(messageFrame.slice(2));
        assert.equal(event, 'chat:message');
        assert.equal(payload.message, 'Hello support.');
        assert.equal(payload.senderType, 'VISITOR');

        const savedMessage = await ChatMessage.findByPk(payload.id);
        assert.equal(savedMessage.conversationId, conversation.id);
        assert.ok(frames.some((frame) => frame.startsWith('40')));
    } finally {
        if (client && client.readyState === WebSocket.OPEN) {
            client.close();
            await new Promise((resolve) => client.addEventListener('close', resolve, { once: true }));
        }
        await new Promise((resolve) => io.close(resolve));
        await ChatConversation.destroy({ where: { id: conversation.id } });
        await sequelize.close();
    }
});

test('operations migration creates support tables with expected indexes', async () => {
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
        'notifications',
        'system_settings',
        'audit_logs',
        'chat_conversations',
        'chat_messages',
    ]);
    assert.equal(tables[0][1].user_id.references.model, 'users');
    assert.equal(tables[4][1].conversation_id.references.model, 'chat_conversations');
    assert.equal(indexes.length, 6);

    const dropped = [];
    await migration.down({
        async dropTable(name) {
            dropped.push(name);
        },
    });
    assert.deepEqual(dropped, [
        'chat_messages',
        'chat_conversations',
        'audit_logs',
        'system_settings',
        'notifications',
    ]);
});
