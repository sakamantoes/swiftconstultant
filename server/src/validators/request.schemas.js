import { z } from 'zod';
import { ENQUIRY_CATEGORIES, REQUEST_STATUSES, REQUEST_TYPES } from '../constants/requests.js';

const emailSchema = z.string()
    .trim()
    .email('Enter a valid email address.')
    .max(254)
    .transform((email) => email.toLowerCase());
const phoneSchema = z.string().trim().min(3).max(32).nullable().optional();
const contactFields = {
    firstName: z.string().trim().min(1).max(80),
    lastName: z.string().trim().min(1).max(80),
    email: emailSchema,
    phone: phoneSchema,
};

export const enquiryCreateSchema = z.object({
    ...contactFields,
    category: z.enum(ENQUIRY_CATEGORIES),
    subject: z.string().trim().min(1).max(180),
    message: z.string().trim().min(1).max(10000),
}).strict();

export const enquiryListQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    status: z.enum(REQUEST_STATUSES).optional(),
    category: z.enum(ENQUIRY_CATEGORIES).optional(),
    search: z.string().trim().min(1).max(150).optional(),
}).strict();

export const requestListQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    type: z.enum(REQUEST_TYPES).optional(),
    status: z.enum(REQUEST_STATUSES).optional(),
    search: z.string().trim().min(1).max(150).optional(),
}).strict();

const requestBase = z.object(contactFields);

export const consultationRequestSchema = requestBase.extend({
    consultationType: z.enum(['VISA', 'IMMIGRATION', 'STUDY', 'WORK', 'TRAVEL', 'ROUTE', 'GENERAL']),
    preferredDate: z.coerce.date(),
    preferredTime: z.string().trim().min(1).max(40),
    mode: z.enum(['VIRTUAL', 'IN_PERSON']).optional(),
    description: z.string().trim().min(1).max(10000),
}).strict();

const passengerSchema = z.object({
    firstName: z.string().trim().min(1).max(80),
    lastName: z.string().trim().min(1).max(80),
    dateOfBirth: z.coerce.date().optional(),
}).strict();

export const flightRequestSchema = requestBase.extend({
    departure: z.string().trim().min(2).max(160),
    destination: z.string().trim().min(2).max(160),
    tripType: z.enum(['ONE_WAY', 'RETURN']),
    departureDate: z.coerce.date(),
    returnDate: z.coerce.date().optional(),
    passengerCount: z.number().int().min(1).max(20),
    passengers: z.array(passengerSchema).min(1).max(20),
    preferredAirline: z.string().trim().max(120).nullable().optional(),
    travelClass: z.enum(['ECONOMY', 'PREMIUM_ECONOMY', 'BUSINESS', 'FIRST']).optional(),
    specialRequests: z.string().trim().max(5000).nullable().optional(),
}).strict().superRefine((request, context) => {
    if (request.passengers.length !== request.passengerCount) {
        context.addIssue({
            code: 'custom',
            path: ['passengers'],
            message: 'Passenger details must match the passenger count.',
        });
    }

    if (request.tripType === 'RETURN' && !request.returnDate) {
        context.addIssue({
            code: 'custom',
            path: ['returnDate'],
            message: 'Return date is required for a return trip.',
        });
    }

    if (request.returnDate && request.returnDate <= request.departureDate) {
        context.addIssue({
            code: 'custom',
            path: ['returnDate'],
            message: 'Return date must be after the departure date.',
        });
    }
});

export const hotelReservationSchema = requestBase.extend({
    hotelName: z.string().trim().min(1).max(180),
    location: z.string().trim().min(1).max(180),
    checkIn: z.coerce.date(),
    checkOut: z.coerce.date(),
    guestCount: z.number().int().min(1).max(30),
    roomCount: z.number().int().min(1).max(20),
    roomPreference: z.string().trim().max(180).nullable().optional(),
    specialRequests: z.string().trim().max(5000).nullable().optional(),
}).strict().refine((reservation) => reservation.checkOut > reservation.checkIn, {
    path: ['checkOut'],
    message: 'Check-out must be after check-in.',
});

export const loungeReservationSchema = requestBase.extend({
    loungeName: z.string().trim().min(1).max(180),
    airport: z.string().trim().min(2).max(160),
    reservationDate: z.coerce.date(),
    preferredTime: z.string().trim().min(1).max(40),
    guestCount: z.number().int().min(1).max(30),
    reservationType: z.string().trim().min(1).max(120),
    specialRequests: z.string().trim().max(5000).nullable().optional(),
}).strict();

export const enquiryIdSchema = z.object({
    id: z.string().uuid(),
}).strict();

export const requestIdSchema = z.object({
    id: z.string().uuid(),
}).strict();

const assignmentFields = {
    assignedTo: z.string().uuid().nullable().optional(),
    followUpAt: z.coerce.date().nullable().optional(),
    note: z.string().trim().max(1000).optional(),
};

export const enquiryUpdateSchema = z.object({
    status: z.enum(REQUEST_STATUSES).optional(),
    ...assignmentFields,
}).strict().refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one enquiry field to update.',
});

export const requestUpdateSchema = z.object({
    status: z.enum(REQUEST_STATUSES).optional(),
    assignedTo: z.string().uuid().nullable().optional(),
    followUpAt: z.coerce.date().nullable().optional(),
    externalReference: z.string().trim().max(120).nullable().optional(),
    isPaid: z.boolean().optional(),
    note: z.string().trim().max(1000).optional(),
}).strict().refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one request field to update.',
});
