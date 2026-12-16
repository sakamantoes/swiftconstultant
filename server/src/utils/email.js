import { Resend } from 'resend';
import nodemailer from 'nodemailer';
import { envConfig } from '../config/constant.js';

export async function sendEmail({ to, subject, text, html }) {
    if (!to || !subject || (!text && !html)) {
        throw new TypeError('Email recipient, subject, and message content are required.');
    }
    if (envConfig.NODE_ENV === 'production') {
        if (!envConfig.RESEND_API_KEY || !envConfig.EMAIL_FROM) {
            throw new Error('Production email delivery requires RESEND_API_KEY and EMAIL_FROM.');
        }
        const resend = new Resend(envConfig.RESEND_API_KEY);
        const { data, error } = await resend.emails.send({
            from: envConfig.EMAIL_FROM,
            to,
            subject,
            ...(text ? { text } : {}),
            ...(html ? { html } : {}),
        });
        if (error) throw new Error(`Resend email delivery failed: ${error.message}`);
        return data;
    }

    if (!envConfig.SMTP_HOST || !envConfig.MAIL_FROM) {
        throw new Error('Development email requires SMTP_HOST and MAIL_FROM.');
    }
    const transporter = nodemailer.createTransport({
        host: envConfig.SMTP_HOST,
        port: envConfig.SMTP_PORT,
        secure: envConfig.SMTP_PORT === 465,
        ...(envConfig.SMTP_USER ? { auth: { user: envConfig.SMTP_USER, pass: envConfig.SMTP_PASSWORD } } : {}),
    });
    return transporter.sendMail({
        from: envConfig.MAIL_FROM,
        to,
        subject,
        ...(text ? { text } : {}),
        ...(html ? { html } : {}),
    });
}
