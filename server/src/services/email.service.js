import { sendEmail } from '../utils/email.js';
import { envConfig } from '../config/constant.js';

export async function trySendEmail(message) {
    try {
        const result = await sendEmail(message);
        return { sent: true, id: result?.id ?? null };
    } catch (error) {
        console.error('Transactional email delivery failed:', {
            name: error?.name || 'UnknownError',
            message: error?.message || 'No provider error message was returned.',
        });
        return { sent: false };
    }
}

export function customerAccountUrl(path, token) {
    const url = new URL(path, `${envConfig.APP_BASE_URL || 'http://localhost:5173'}/`);
    url.searchParams.set('token', token);
    return url.toString();
}

export async function sendRequestReceipt({ to, firstName, reference, type }) {
    return trySendEmail({
        to,
        subject: `SwiftLux received your ${type.toLowerCase()} request`,
        text: `Hello ${firstName},\n\nWe received your ${type.toLowerCase()} request. Your reference is ${reference}. Our team will review it and follow up with you. You can sign in at ${envConfig.APP_BASE_URL}/account to track it.\n\nThis is a request, not a confirmed booking.`,
    });
}

export async function sendStaffFirstResponseEmail({ to, firstName, staffName }) {
    return trySendEmail({
        to,
        subject: 'A SwiftLux advisor has replied to you',
        text: `Hello ${firstName || 'there'},\n\n${staffName || 'A SwiftLux advisor'} has sent the first reply to your conversation. Sign in to your SwiftLux account at ${envConfig.APP_BASE_URL}/account to read and reply.\n\nSwiftLux Consult Ltd.`,
    });
}

export async function sendReceiptTicketConfirmation({ to, firstName, reference, type, externalReference }) {
    return trySendEmail({
        to,
        subject: `Your SwiftLux ${type.toLowerCase()} receipt or ticket has been checked`,
        text: `Hello ${firstName || 'there'},\n\nOur team has checked and marked the receipt or ticket for your ${type.toLowerCase()} request as paid. Your request reference is ${reference}.${externalReference ? ` Provider reference: ${externalReference}.` : ''}\n\nSign in at ${envConfig.APP_BASE_URL}/account to view the latest request details.\n\nThis confirmation records the team's manual check; it does not process a payment.`,
    });
}

export async function sendStatusUpdate({ to, firstName, reference, status, type }) {
    if (status === 'CONFIRMED' && type && type !== 'CONSULTATION') {
        return trySendEmail({
            to,
            subject: `Your SwiftLux ${type.toLowerCase()} booking is confirmed`,
            text: `Hello ${firstName},\n\nYour SwiftLux ${type.toLowerCase()} booking has been confirmed by our team. Your reference is ${reference}. Sign in at ${envConfig.APP_BASE_URL}/account to view the request details or contact your advisor.\n\nThank you for choosing SwiftLux.`,
        });
    }

    return trySendEmail({
        to,
        subject: `SwiftLux request ${reference} update`,
        text: `Hello ${firstName},\n\nThe status of your SwiftLux request ${reference} is now ${status.replaceAll('_', ' ').toLowerCase()}. Sign in at ${envConfig.APP_BASE_URL}/account to view your request details or contact our team.\n\nA status update does not itself confirm a flight, hotel, or lounge booking.`,
    });
}
