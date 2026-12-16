import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import test from 'node:test';

process.env.JWT_SECRET = 'test-secret-for-swiftlux-media-upload-32-bytes';

const [
    { default: app },
    { User },
    { MediaAsset },
    { envConfig },
    { v2: cloudinary },
    { sendEmail },
    { sendStatusUpdate },
    { signAccessToken },
    mediaMigration,
] = await Promise.all([
    import('../src/app.js'),
    import('../src/models/auth.models.js'),
    import('../src/models/operations.models.js'),
    import('../src/config/constant.js'),
    import('cloudinary'),
    import('../src/utils/email.js'),
    import('../src/services/email.service.js'),
    import('../src/utils/jwt.js'),
    import('../src/database/migrations/20261211180000-create-media-assets.js'),
]);

test('media endpoint requires staff authentication and reports missing provider configuration', async () => {
    const originalUserFindByPk = User.findByPk;
    const cloudConfig = {
        cloudName: envConfig.CLOUDINARY_CLOUD_NAME,
        apiKey: envConfig.CLOUDINARY_API_KEY,
        apiSecret: envConfig.CLOUDINARY_API_SECRET,
    };
    User.findByPk = async () => ({
        id: 'manager-id',
        firstName: 'Media',
        lastName: 'Manager',
        email: 'manager@example.com',
        role: 'CONTENT_MANAGER',
        isActive: true,
    });
    envConfig.CLOUDINARY_CLOUD_NAME = undefined;
    envConfig.CLOUDINARY_API_KEY = undefined;
    envConfig.CLOUDINARY_API_SECRET = undefined;

    const server = createServer(app);
    try {
        await new Promise((resolve, reject) => {
            server.once('error', reject);
            server.listen(0, '127.0.0.1', resolve);
        });
        const formData = new FormData();
        formData.append('file', new Blob([new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])], {
            type: 'image/png',
        }), 'image.png');
        const response = await fetch(`http://127.0.0.1:${server.address().port}/api/v1/admin/media/upload`, {
            method: 'POST',
            headers: { authorization: `Bearer ${signAccessToken('manager-id')}` },
            body: formData,
        });
        assert.equal(response.status, 503);
        assert.match((await response.json()).message, /not configured/);
    } finally {
        User.findByPk = originalUserFindByPk;
        envConfig.CLOUDINARY_CLOUD_NAME = cloudConfig.cloudName;
        envConfig.CLOUDINARY_API_KEY = cloudConfig.apiKey;
        envConfig.CLOUDINARY_API_SECRET = cloudConfig.apiSecret;
        await new Promise((resolve, reject) => {
            server.close((error) => error ? reject(error) : resolve());
        });
    }
});

test('media endpoint uploads to Cloudinary and persists the returned URL', async () => {
    const originals = {
        userFindByPk: User.findByPk,
        mediaCreate: MediaAsset.create,
        uploadStream: cloudinary.uploader.upload_stream,
        cloudName: envConfig.CLOUDINARY_CLOUD_NAME,
        apiKey: envConfig.CLOUDINARY_API_KEY,
        apiSecret: envConfig.CLOUDINARY_API_SECRET,
    };
    let assetValues;
    User.findByPk = async () => ({
        id: 'manager-id',
        firstName: 'Media',
        lastName: 'Manager',
        email: 'manager@example.com',
        role: 'CONTENT_MANAGER',
        isActive: true,
    });
    envConfig.CLOUDINARY_CLOUD_NAME = 'test-cloud';
    envConfig.CLOUDINARY_API_KEY = 'test-api-key';
    envConfig.CLOUDINARY_API_SECRET = 'test-api-secret';
    cloudinary.uploader.upload_stream = (options, callback) => ({
        end() {
            callback(null, {
                secure_url: 'https://res.cloudinary.com/test-cloud/image/upload/test-image.png',
                public_id: 'travelswift/test-image',
                format: 'png',
                bytes: 128,
                width: 10,
                height: 10,
            });
        },
    });
    MediaAsset.create = async (values) => {
        assetValues = values;
        return { id: 'asset-id', ...values };
    };

    const server = createServer(app);
    try {
        await new Promise((resolve, reject) => {
            server.once('error', reject);
            server.listen(0, '127.0.0.1', resolve);
        });
        const formData = new FormData();
        formData.append('file', new Blob([new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])], {
            type: 'image/png',
        }), 'uploaded.png');
        const response = await fetch(`http://127.0.0.1:${server.address().port}/api/v1/admin/media/upload`, {
            method: 'POST',
            headers: { authorization: `Bearer ${signAccessToken('manager-id')}` },
            body: formData,
        });
        assert.equal(response.status, 201);
        const body = await response.json();
        assert.equal(body.data.id, 'asset-id');
        assert.equal(body.data.url, 'https://res.cloudinary.com/test-cloud/image/upload/test-image.png');
        assert.equal(assetValues.uploadedBy, 'manager-id');
        assert.equal(assetValues.url, body.data.url);
        assert.equal(assetValues.publicId, 'travelswift/test-image');
    } finally {
        User.findByPk = originals.userFindByPk;
        MediaAsset.create = originals.mediaCreate;
        cloudinary.uploader.upload_stream = originals.uploadStream;
        envConfig.CLOUDINARY_CLOUD_NAME = originals.cloudName;
        envConfig.CLOUDINARY_API_KEY = originals.apiKey;
        envConfig.CLOUDINARY_API_SECRET = originals.apiSecret;
        await new Promise((resolve, reject) => {
            server.close((error) => error ? reject(error) : resolve());
        });
    }
});

test('email utility fails explicitly when Resend settings are absent', async () => {
    const resendConfig = {
        apiKey: envConfig.RESEND_API_KEY,
        from: envConfig.EMAIL_FROM,
    };
    envConfig.RESEND_API_KEY = undefined;
    envConfig.EMAIL_FROM = undefined;
    try {
        await assert.rejects(
            sendEmail({ to: 'customer@example.com', subject: 'Update', text: 'Request received.' }),
            /RESEND_API_KEY and EMAIL_FROM/,
        );
    } finally {
        envConfig.RESEND_API_KEY = resendConfig.apiKey;
        envConfig.EMAIL_FROM = resendConfig.from;
    }
});

test('email utility sends through Resend with the configured sender', async () => {
    const originalFetch = globalThis.fetch;
    const resendConfig = {
        apiKey: envConfig.RESEND_API_KEY,
        from: envConfig.EMAIL_FROM,
    };
    let requestUrl;
    let requestOptions;
    envConfig.RESEND_API_KEY = 're_test_key';
    envConfig.EMAIL_FROM = 'TravelSwift <noreply@example.com>';
    globalThis.fetch = async (url, options) => {
        requestUrl = url;
        requestOptions = options;
        return new Response(JSON.stringify({ id: 'email-id' }), {
            status: 200,
            headers: { 'content-type': 'application/json' },
        });
    };
    try {
        const result = await sendEmail({
            to: 'customer@example.com',
            subject: 'Request update',
            text: 'Your request was received.',
        });
        assert.equal(result.id, 'email-id');
        assert.match(String(requestUrl), /api\.resend\.com\/emails$/);
        assert.equal(new Headers(requestOptions.headers).get('authorization'), 'Bearer re_test_key');
        assert.deepEqual(JSON.parse(requestOptions.body), {
            from: 'TravelSwift <noreply@example.com>',
            to: 'customer@example.com',
            subject: 'Request update',
            text: 'Your request was received.',
        });
    } finally {
        globalThis.fetch = originalFetch;
        envConfig.RESEND_API_KEY = resendConfig.apiKey;
        envConfig.EMAIL_FROM = resendConfig.from;
    }
});

test('confirmed service requests email the customer with the booking reference', async () => {
    const originalFetch = globalThis.fetch;
    const originalApiKey = envConfig.RESEND_API_KEY;
    const originalFrom = envConfig.EMAIL_FROM;
    const originalBaseUrl = envConfig.APP_BASE_URL;
    let request;
    envConfig.RESEND_API_KEY = 're_test_key';
    envConfig.EMAIL_FROM = 'SwiftLux <noreply@example.com>';
    envConfig.APP_BASE_URL = 'https://swiftlux.example.com';
    globalThis.fetch = async (url, options) => {
        request = { url: String(url), body: JSON.parse(options.body) };
        return new Response(JSON.stringify({ id: 'confirmation-email-id' }), {
            status: 200,
            headers: { 'content-type': 'application/json' },
        });
    };
    try {
        const result = await sendStatusUpdate({
            to: 'traveller@example.com',
            firstName: 'Ada',
            reference: 'SR-2026-ABC123',
            status: 'CONFIRMED',
            type: 'HOTEL',
        });
        assert.equal(result.sent, true);
        assert.match(request.url, /api\.resend\.com\/emails$/);
        assert.equal(request.body.to, 'traveller@example.com');
        assert.equal(request.body.subject, 'Your SwiftLux hotel booking is confirmed');
        assert.match(request.body.text, /SR-2026-ABC123/);
        assert.match(request.body.text, /https:\/\/swiftlux\.example\.com\/account/);
    } finally {
        globalThis.fetch = originalFetch;
        envConfig.RESEND_API_KEY = originalApiKey;
        envConfig.EMAIL_FROM = originalFrom;
        envConfig.APP_BASE_URL = originalBaseUrl;
    }
});

test('media asset migration stores Cloudinary URLs and uploader metadata', async () => {
    const tables = [];
    const indexes = [];
    await mediaMigration.up({
        async createTable(...args) {
            tables.push(args);
        },
        async addIndex(...args) {
            indexes.push(args);
        },
    });
    const [tableName, columns] = tables[0];
    assert.equal(tableName, 'media_assets');
    assert.equal(columns.url.allowNull, false);
    assert.equal(columns.public_id.unique, true);
    assert.equal(columns.uploaded_by.references.model, 'users');
    assert.equal(indexes.length, 1);

    const dropped = [];
    await mediaMigration.down({
        async dropTable(name) {
            dropped.push(name);
        },
    });
    assert.deepEqual(dropped, ['media_assets']);
});
