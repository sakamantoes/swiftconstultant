import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import test from 'node:test';

const { default: app } = await import('../src/app.js');

test('health endpoint checks the database and app returns safe errors', async () => {
    const server = createServer(app);
    try {
        await new Promise((resolve, reject) => {
            server.once('error', reject);
            server.listen(0, '127.0.0.1', resolve);
        });
        const baseUrl = `http://127.0.0.1:${server.address().port}`;

        const health = await fetch(`${baseUrl}/api/v1/health`);
        assert.equal(health.status, 200);
        assert.deepEqual(await health.json(), { status: 'ok', database: 'connected' });
        assert.ok(health.headers.get('x-content-type-options'));

        const missing = await fetch(`${baseUrl}/api/v1/does-not-exist`);
        assert.equal(missing.status, 404);
        assert.deepEqual(await missing.json(), { message: 'Route not found.' });

        const malformedJson = await fetch(`${baseUrl}/api/v1/enquiries`, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: '{',
        });
        assert.equal(malformedJson.status, 400);
        assert.deepEqual(await malformedJson.json(), {
            message: 'Request body must contain valid JSON.',
        });
    } finally {
        await new Promise((resolve, reject) => {
            server.close((error) => error ? reject(error) : resolve());
        });
    }
});
