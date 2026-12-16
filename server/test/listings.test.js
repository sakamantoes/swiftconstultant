import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import test from 'node:test';

process.env.JWT_SECRET = 'test-secret-for-swiftlux-listings-at-least-32-bytes';

const [
    { default: app },
    { User },
    { Destination, Opportunity, Promotion },
    { Hotel },
    { Lounge },
    { signAccessToken },
    listingMigration,
    venueMigration,
    opportunityImageMigration,
] = await Promise.all([
    import('../src/app.js'),
    import('../src/models/auth.models.js'),
    import('../src/models/content.models.js'),
    import('../src/models/hotels.models.js'),
    import('../src/models/lounges.models.js'),
    import('../src/utils/jwt.js'),
    import('../src/database/migrations/20261211140000-create-destination-opportunity-promotion.js'),
    import('../src/database/migrations/20261211150000-create-hotels-and-lounges.js'),
    import('../src/database/migrations/20261214130000-add-opportunity-image.js'),
]);

test('opportunity image migration adds and removes the listing cover image column', async () => {
    let added;
    let removed;
    await opportunityImageMigration.up({ async addColumn(...args) { added = args; } });
    await opportunityImageMigration.down({ async removeColumn(...args) { removed = args; } });
    assert.equal(added[0], 'opportunities');
    assert.equal(added[1], 'image_url');
    assert.equal(added[2].allowNull, true);
    assert.deepEqual(removed, ['opportunities', 'image_url']);
});

test('public destination, opportunity, and promotion listings enforce publication rules', async () => {
    const originals = {
        userFindByPk: User.findByPk,
        destinationList: Destination.findAndCountAll,
        destinationDetail: Destination.findOne,
        opportunityList: Opportunity.findAndCountAll,
        promotionList: Promotion.findAndCountAll,
    };
    let destinationOptions;
    let opportunityOptions;
    let promotionOptions;
    let destinationDetailOptions;
    const now = new Date();
    const opportunityRecord = {
        id: 'opp-id',
        deadline: new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000),
        toJSON() {
            return { id: this.id, deadline: this.deadline };
        },
    };
    User.findByPk = async () => ({
        id: 'staff-id',
        firstName: 'Content',
        lastName: 'Manager',
        email: 'manager@example.com',
        role: 'CONTENT_MANAGER',
        isActive: true,
    });
    Destination.findAndCountAll = async (options) => {
        destinationOptions = options;
        return { count: 1, rows: [{ id: 'dest-id', toJSON: () => ({ id: 'dest-id' }) }] };
    };
    Destination.findOne = async (options) => {
        destinationDetailOptions = options;
        return null;
    };
    Opportunity.findAndCountAll = async (options) => {
        opportunityOptions = options;
        return { count: 1, rows: [opportunityRecord] };
    };
    Promotion.findAndCountAll = async (options) => {
        promotionOptions = options;
        return { count: 0, rows: [] };
    };

    const server = createServer(app);

    try {
        await new Promise((resolve, reject) => {
            server.once('error', reject);
            server.listen(0, '127.0.0.1', resolve);
        });
        const baseUrl = `http://127.0.0.1:${server.address().port}`;

        const destinations = await fetch(`${baseUrl}/api/v1/destinations?countryCode=ca&featured=true`);
        assert.equal(destinations.status, 200);
        assert.equal(destinationOptions.where.isPublished, true);
        assert.equal(destinationOptions.where.isActive, true);
        assert.equal(destinationOptions.where.countryCode, 'CA');
        assert.equal(destinationOptions.where.isFeatured, true);

        const opportunityResponse = await fetch(`${baseUrl}/api/v1/opportunities?type=SCHOLARSHIP`);
        assert.equal(opportunityResponse.status, 200);
        const opportunityBody = await opportunityResponse.json();
        assert.equal(opportunityOptions.where.type, 'SCHOLARSHIP');
        assert.equal(opportunityBody.data[0].opportunityStatus, 'CLOSING_SOON');

        const promotions = await fetch(`${baseUrl}/api/v1/promotions`);
        assert.equal(promotions.status, 200);
        assert.ok(promotionOptions.where.startsAt);
        assert.equal(promotionOptions.where.isPublished, true);
        assert.equal(promotionOptions.where.isActive, true);

        const unpublishedDestination = await fetch(`${baseUrl}/api/v1/destinations/not-published`);
        assert.equal(unpublishedDestination.status, 404);
        assert.equal(destinationDetailOptions.where.isPublished, true);
        assert.equal(destinationDetailOptions.where.isActive, true);
    } finally {
        User.findByPk = originals.userFindByPk;
        Destination.findAndCountAll = originals.destinationList;
        Destination.findOne = originals.destinationDetail;
        Opportunity.findAndCountAll = originals.opportunityList;
        Promotion.findAndCountAll = originals.promotionList;
        await new Promise((resolve, reject) => {
            server.close((error) => error ? reject(error) : resolve());
        });
    }
});

test('content managers can create, update, and archive listings with validated fields', async () => {
    const originals = {
        userFindByPk: User.findByPk,
        destinationCreate: Destination.create,
        destinationFindByPk: Destination.findByPk,
        promotionCreate: Promotion.create,
    };
    let createdDestination;
    let destinationUpdate;
    User.findByPk = async () => ({
        id: 'staff-id',
        firstName: 'Content',
        lastName: 'Manager',
        email: 'manager@example.com',
        role: 'CONTENT_MANAGER',
        isActive: true,
    });
    Destination.create = async (values) => {
        createdDestination = values;
        return { id: 'dest-id', ...values };
    };
    Destination.findByPk = async () => ({
        id: 'dest-id',
        publishedAt: null,
        archivedAt: null,
        async update(values) {
            destinationUpdate = values;
            Object.assign(this, values);
        },
    });
    Promotion.create = async (values) => values;

    const server = createServer(app);

    try {
        await new Promise((resolve, reject) => {
            server.once('error', reject);
            server.listen(0, '127.0.0.1', resolve);
        });
        const baseUrl = `http://127.0.0.1:${server.address().port}/api/v1/admin`;
        const headers = {
            authorization: `Bearer ${signAccessToken('staff-id')}`,
            'content-type': 'application/json',
        };
        const createResponse = await fetch(`${baseUrl}/destinations`, {
            method: 'POST',
            headers,
            body: JSON.stringify({
                name: 'Canada',
                slug: 'Canada',
                countryCode: 'ca',
                description: 'Destination overview.',
                isPublished: true,
            }),
        });
        assert.equal(createResponse.status, 201);
        assert.equal(createdDestination.slug, 'canada');
        assert.equal(createdDestination.countryCode, 'CA');
        assert.ok(createdDestination.publishedAt instanceof Date);
        assert.deepEqual(createdDestination.popularCities, []);

        const invalidPromotion = await fetch(`${baseUrl}/promotions`, {
            method: 'POST',
            headers,
            body: JSON.stringify({
                title: 'Bad dates',
                slug: 'bad-dates',
                description: 'Dates are invalid.',
                startsAt: '2027-08-02T00:00:00.000Z',
                endsAt: '2027-08-01T00:00:00.000Z',
            }),
        });
        assert.equal(invalidPromotion.status, 400);

        const archive = await fetch(`${baseUrl}/destinations/d52a20e7-9e93-4748-8ff3-0bf10f1ebaf8`, {
            method: 'DELETE',
            headers,
        });
        assert.equal(archive.status, 200);
        assert.equal(destinationUpdate.isActive, false);
        assert.equal(destinationUpdate.isPublished, false);
        assert.ok(destinationUpdate.archivedAt instanceof Date);
    } finally {
        User.findByPk = originals.userFindByPk;
        Destination.create = originals.destinationCreate;
        Destination.findByPk = originals.destinationFindByPk;
        Promotion.create = originals.promotionCreate;
        await new Promise((resolve, reject) => {
            server.close((error) => error ? reject(error) : resolve());
        });
    }
});

test('listing migrations create unique slugs and publication indexes', async () => {
    const tables = [];
    const indexes = [];
    const dropped = [];
    await listingMigration.up({
        async createTable(...args) {
            tables.push(args);
        },
        async addIndex(...args) {
            indexes.push(args);
        },
    });
    assert.deepEqual(tables.map(([name]) => name), ['destinations', 'opportunities', 'promotions']);
    assert.equal(tables[0][1].slug.unique, true);
    assert.equal(tables[1][1].slug.unique, true);
    assert.equal(tables[2][1].slug.unique, true);
    assert.equal(indexes.length, 4);

    await listingMigration.down({
        async dropTable(name) {
            dropped.push(name);
        },
    });
    assert.deepEqual(dropped, ['promotions', 'opportunities', 'destinations']);
});

test('hotel and lounge listings can be published, searched, and managed without float prices', async () => {
    const originals = {
        userFindByPk: User.findByPk,
        hotelList: Hotel.findAndCountAll,
        loungeList: Lounge.findAndCountAll,
        hotelCreate: Hotel.create,
    };
    let hotelOptions;
    let loungeOptions;
    let hotelCreated;
    User.findByPk = async () => ({
        id: 'staff-id',
        firstName: 'Content',
        lastName: 'Manager',
        email: 'manager@example.com',
        role: 'CONTENT_MANAGER',
        isActive: true,
    });
    Hotel.findAndCountAll = async (options) => {
        hotelOptions = options;
        return { count: 0, rows: [] };
    };
    Lounge.findAndCountAll = async (options) => {
        loungeOptions = options;
        return { count: 0, rows: [] };
    };
    Hotel.create = async (values) => {
        hotelCreated = values;
        return values;
    };

    const server = createServer(app);

    try {
        await new Promise((resolve, reject) => {
            server.once('error', reject);
            server.listen(0, '127.0.0.1', resolve);
        });
        const baseUrl = `http://127.0.0.1:${server.address().port}`;
        const hotelList = await fetch(`${baseUrl}/api/v1/hotels?country=Nigeria&city=Lagos`);
        assert.equal(hotelList.status, 200);
        assert.equal(hotelOptions.where.country, 'Nigeria');
        assert.equal(hotelOptions.where.city, 'Lagos');
        assert.equal(hotelOptions.where.isPublished, true);

        const loungeList = await fetch(`${baseUrl}/api/v1/lounges?airportCode=LOS`);
        assert.equal(loungeList.status, 200);
        assert.equal(loungeOptions.where.airportCode, 'LOS');
        assert.equal(loungeOptions.where.isActive, true);

        const headers = {
            authorization: `Bearer ${signAccessToken('staff-id')}`,
            'content-type': 'application/json',
        };
        const response = await fetch(`${baseUrl}/api/v1/admin/hotels`, {
            method: 'POST',
            headers,
            body: JSON.stringify({
                name: 'Swift Hotel',
                slug: 'swift-hotel',
                description: 'Hotel listing.',
                country: 'Nigeria',
                city: 'Lagos',
                priceFromKobo: 25000000,
                roomTypes: [{ name: 'Standard', amenities: ['Wi-Fi'] }],
            }),
        });
        assert.equal(response.status, 201);
        assert.equal(hotelCreated.currency, 'NGN');
        assert.deepEqual(hotelCreated.facilities, []);
        assert.equal(hotelCreated.priceFromKobo, 25000000);

        const invalidPrice = await fetch(`${baseUrl}/api/v1/admin/hotels`, {
            method: 'POST',
            headers,
            body: JSON.stringify({
                name: 'Invalid Price Hotel',
                slug: 'invalid-price-hotel',
                description: 'Prices must be integer kobo.',
                country: 'Nigeria',
                city: 'Lagos',
                priceFromKobo: 250.5,
            }),
        });
        assert.equal(invalidPrice.status, 400);
    } finally {
        User.findByPk = originals.userFindByPk;
        Hotel.findAndCountAll = originals.hotelList;
        Lounge.findAndCountAll = originals.loungeList;
        Hotel.create = originals.hotelCreate;
        await new Promise((resolve, reject) => {
            server.close((error) => error ? reject(error) : resolve());
        });
    }
});

test('venue migration stores prices as integer kobo and indexes location lookups', async () => {
    const tables = [];
    const indexes = [];
    await venueMigration.up({
        async createTable(...args) {
            tables.push(args);
        },
        async addIndex(...args) {
            indexes.push(args);
        },
    });
    assert.deepEqual(tables.map(([name]) => name), ['hotels', 'lounges']);
    assert.equal(tables[0][1].price_from_kobo.type.key, 'INTEGER');
    assert.equal(tables[1][1].price_from_kobo.type.key, 'INTEGER');
    assert.equal(indexes.length, 2);

    const dropped = [];
    await venueMigration.down({
        async dropTable(name) {
            dropped.push(name);
        },
    });
    assert.deepEqual(dropped, ['lounges', 'hotels']);
});
