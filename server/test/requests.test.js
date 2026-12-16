import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import test from 'node:test';

process.env.JWT_SECRET = 'test-secret-for-swiftlux-requests-at-least-32-bytes';

const [
    { default: app },
    { User },
    { Customer },
    { Enquiry, EnquiryNote },
    { ServiceRequest, ServiceRequestNote, ServiceRequestStatusHistory },
    { sequelize },
    { signAccessToken },
    { envConfig },
] = await Promise.all([
    import('../src/app.js'),
    import('../src/models/auth.models.js'),
    import('../src/models/customers.models.js'),
    import('../src/models/enquiries.models.js'),
    import('../src/models/reservations.models.js'),
    import('../src/config/db.js'),
    import('../src/utils/jwt.js'),
    import('../src/config/constant.js'),
]);
envConfig.RESEND_API_KEY = undefined;
envConfig.EMAIL_FROM = undefined;

test('public enquiry, consultation, flight, hotel, and lounge requests validate and persist', async () => {
    const originals = {
        customerFindOne: Customer.findOne,
        customerCreate: Customer.create,
        enquiryCreate: Enquiry.create,
        requestCreate: ServiceRequest.create,
    };
    const createdEnquiries = [];
    const createdRequests = [];
    Customer.findOne = async () => null;
    Customer.create = async (details) => ({ id: `customer-${details.email}`, ...details });
    Enquiry.create = async (details) => {
        const enquiry = { ...details, status: 'NEW' };
        createdEnquiries.push(enquiry);
        return enquiry;
    };
    ServiceRequest.create = async (details) => {
        const request = { ...details, status: 'NEW' };
        createdRequests.push(request);
        return request;
    };

    const server = createServer(app);

    try {
        await new Promise((resolve, reject) => {
            server.once('error', reject);
            server.listen(0, '127.0.0.1', resolve);
        });
        const baseUrl = `http://127.0.0.1:${server.address().port}/api/v1`;
        const send = (path, body) => fetch(`${baseUrl}${path}`, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(body),
        });
        const contact = {
            firstName: 'Ada',
            lastName: 'Lovelace',
            email: 'ADA@example.com',
            phone: '+123456789',
        };

        const enquiry = await send('/enquiries', {
            ...contact,
            category: 'VISA',
            subject: 'Visitor visa guidance',
            message: 'Please contact me about the application process.',
        });
        assert.equal(enquiry.status, 201);
        const enquiryBody = await enquiry.json();
        assert.match(enquiryBody.data.reference, /^ENQ-\d{4}-[A-F0-9]{12}$/);
        assert.equal(createdEnquiries[0].category, 'VISA');
        assert.equal(createdEnquiries[0].status, 'NEW');

        const consultation = await send('/consultations', {
            ...contact,
            consultationType: 'STUDY',
            preferredDate: '2027-03-01T10:00:00.000Z',
            preferredTime: '10:00',
            mode: 'VIRTUAL',
            description: 'Study abroad consultation.',
        });
        assert.equal(consultation.status, 201);
        assert.equal(createdRequests.at(-1).type, 'CONSULTATION');

        const flight = await send('/flights/requests', {
            ...contact,
            departure: 'Lagos',
            destination: 'London',
            tripType: 'RETURN',
            departureDate: '2027-04-01T00:00:00.000Z',
            returnDate: '2027-04-14T00:00:00.000Z',
            passengerCount: 1,
            passengers: [{ firstName: 'Ada', lastName: 'Lovelace' }],
        });
        assert.equal(flight.status, 201);
        assert.equal(createdRequests.at(-1).type, 'FLIGHT');
        assert.equal(createdRequests.at(-1).details.passengerCount, 1);

        const invalidFlight = await send('/flights/requests', {
            ...contact,
            departure: 'Lagos',
            destination: 'London',
            tripType: 'RETURN',
            departureDate: '2027-04-14T00:00:00.000Z',
            returnDate: '2027-04-01T00:00:00.000Z',
            passengerCount: 2,
            passengers: [{ firstName: 'Ada', lastName: 'Lovelace' }],
        });
        assert.equal(invalidFlight.status, 400);

        const hotel = await send('/hotel-reservations', {
            ...contact,
            hotelName: 'Example Hotel',
            location: 'London',
            checkIn: '2027-05-01T00:00:00.000Z',
            checkOut: '2027-05-05T00:00:00.000Z',
            guestCount: 2,
            roomCount: 1,
        });
        assert.equal(hotel.status, 201);
        assert.equal(createdRequests.at(-1).type, 'HOTEL');

        const invalidHotel = await send('/hotel-reservations', {
            ...contact,
            hotelName: 'Example Hotel',
            location: 'London',
            checkIn: '2027-05-05T00:00:00.000Z',
            checkOut: '2027-05-01T00:00:00.000Z',
            guestCount: 2,
            roomCount: 1,
        });
        assert.equal(invalidHotel.status, 400);

        const lounge = await send('/lounge-reservations', {
            ...contact,
            loungeName: 'Example Lounge',
            airport: 'LHR',
            reservationDate: '2027-05-02T00:00:00.000Z',
            preferredTime: '11:00',
            guestCount: 2,
            reservationType: 'Arrival',
        });
        assert.equal(lounge.status, 201);
        assert.equal(createdRequests.at(-1).type, 'LOUNGE');
        assert.equal(createdRequests.length, 4);
    } finally {
        Customer.findOne = originals.customerFindOne;
        Customer.create = originals.customerCreate;
        Enquiry.create = originals.enquiryCreate;
        ServiceRequest.create = originals.requestCreate;
        await new Promise((resolve, reject) => {
            server.close((error) => error ? reject(error) : resolve());
        });
    }
});

test('admin can assign requests, change status, and add private notes', async () => {
    const originals = {
        userFindByPk: User.findByPk,
        enquiryFindByPk: Enquiry.findByPk,
        enquiryNoteCreate: EnquiryNote.create,
        serviceRequestFindByPk: ServiceRequest.findByPk,
        statusHistoryCreate: ServiceRequestStatusHistory.create,
        requestNoteCreate: ServiceRequestNote.create,
        transaction: sequelize.transaction,
    };
    const enquiryId = 'c4a76075-6d66-4b0d-8670-cb743c7cc2cc';
    const requestId = 'd52a20e7-9e93-4748-8ff3-0bf10f1ebaf8';
    const assignedTo = '974e3be0-03b6-44d7-8a5e-b135470c3e9a';
    const enquiryNotes = [];
    const statusHistory = [];
    const requestNotes = [];

    User.findByPk = async (id) => ({
        id,
        isActive: true,
        firstName: 'Staff',
        lastName: 'Member',
        email: 'staff@example.com',
        role: 'MANAGER',
    });
    const enquiry = {
        id: enquiryId,
        status: 'NEW',
        async update(values) {
            Object.assign(this, values);
        },
    };
    const request = {
        id: requestId,
        type: 'HOTEL',
        status: 'NEW',
        async update(values) {
            Object.assign(this, values);
        },
    };
    Enquiry.findByPk = async () => enquiry;
    EnquiryNote.create = async (note) => enquiryNotes.push(note);
    ServiceRequest.findByPk = async () => request;
    ServiceRequestStatusHistory.create = async (entry) => statusHistory.push(entry);
    ServiceRequestNote.create = async (note) => requestNotes.push(note);
    sequelize.transaction = async (callback) => callback({ testTransaction: true });

    const server = createServer(app);

    try {
        await new Promise((resolve, reject) => {
            server.once('error', reject);
            server.listen(0, '127.0.0.1', resolve);
        });
        const baseUrl = `http://127.0.0.1:${server.address().port}/api/v1/admin`;
        const token = signAccessToken('manager-id');
        const patch = (path, body) => fetch(`${baseUrl}${path}`, {
            method: 'PATCH',
            headers: {
                authorization: `Bearer ${token}`,
                'content-type': 'application/json',
            },
            body: JSON.stringify(body),
        });

        const enquiryResponse = await patch(`/enquiries/${enquiryId}`, {
            status: 'IN_PROGRESS',
            assignedTo,
            note: 'Customer contacted.',
        });
        assert.equal(enquiryResponse.status, 200);
        assert.equal(enquiry.status, 'IN_PROGRESS');
        assert.equal(enquiry.assignedTo, assignedTo);
        assert.equal(enquiryNotes[0].content, 'Customer contacted.');

        const requestResponse = await patch(`/requests/${requestId}`, {
            status: 'AWAITING_PROVIDER',
            assignedTo,
            note: 'Checking availability with the hotel.',
        });
        assert.equal(requestResponse.status, 200);
        assert.equal(request.status, 'AWAITING_PROVIDER');
        assert.equal(statusHistory[0].previousStatus, 'NEW');
        assert.equal(statusHistory[0].newStatus, 'AWAITING_PROVIDER');
        assert.equal(requestNotes[0].content, 'Checking availability with the hotel.');

        const invalidStatus = await patch(`/requests/${requestId}`, { status: 'PAID' });
        assert.equal(invalidStatus.status, 400);
    } finally {
        User.findByPk = originals.userFindByPk;
        Enquiry.findByPk = originals.enquiryFindByPk;
        EnquiryNote.create = originals.enquiryNoteCreate;
        ServiceRequest.findByPk = originals.serviceRequestFindByPk;
        ServiceRequestStatusHistory.create = originals.statusHistoryCreate;
        ServiceRequestNote.create = originals.requestNoteCreate;
        sequelize.transaction = originals.transaction;
        await new Promise((resolve, reject) => {
            server.close((error) => error ? reject(error) : resolve());
        });
    }
});
