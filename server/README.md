# SwiftLux server

## Local setup

1. Install the server dependencies with `npm install`.
2. Copy `.env.example` to `.env.development` and set the local MySQL connection.
3. Set `JWT_SECRET` to a random value of at least 32 bytes.
4. Configure `APP_BASE_URL` as the public website origin and `CORS_ORIGINS` as a comma-separated allowlist.
5. Run `npm run db:migrate`, then `npm run db:seed-admin`.
6. Run `npm run dev`. The Vite client runs on port 5173 and proxies API requests to port 3000.

Do not commit `.env` files. In production, set environment variables through the hosting provider's secret manager, use HTTPS, and set `APP_BASE_URL` and `CORS_ORIGINS` to the production website origins.

## Customer accounts and email

Customers can create an account with their email and password and are signed in immediately at `/account`; account creation does not send or require a verification email. The account email is used for request receipts, password reset links, and advisor updates. When staff confirm a flight, hotel, or lounge request, a confirmation email is sent to the email on that request. Configure `RESEND_API_KEY` and `EMAIL_FROM` to deliver password reset, request-receipt, and status-update emails. If email delivery fails for a new request, the request remains saved and the website asks the customer to keep their reference.

Customer account schema changes are applied by the migration command. Existing enquiry and request records become visible after a customer creates an account using the same email address used when submitting them.

## Content publishing

Staff with content permissions use the admin area to manage the service catalogue and website content. Published services feed the website's service sections; published `HOMEPAGE_HERO` banners update the landing-page hero; published blog posts and other CMS records appear in the public content area. Use Media Library to upload images and copy their returned URL into a content record.

The admin content editor provides structured forms for services, blog posts, banners, pages, FAQs, testimonials, scholarships/opportunities, hotels, and airport lounges. Hotel room types and lounge operating hours are entered as JSON; upload listing photos in Media Library and paste the image URLs into the listing form. For new services, blog posts, and FAQs, create the relevant category first and select it in the form. Publish records using the publish checkbox. A published `HOMEPAGE_HERO` banner appears in the landing-page hero. Public listings are available at `/hotels`, `/lounges`, and `/opportunities`; hotel and lounge listings open a prefilled request form, and scholarship records can link to their application provider or an advisor consultation.

## Booking scope

Flight search, hotel inventory, and lounge inventory are not connected to supplier APIs. Public listings are staff-managed catalog entries, not live inventory or availability guarantees. A booking submission creates a request for staff review; staff contact suppliers outside the system and record provider references and status changes. Customers can view requests and enquiries at `/account`; booking requests do not issue tickets or PNRs. There is no online payment checkout or push-notification provider configured. Do not mark a request confirmed until the supplier has confirmed it outside the system. Email receipts and status/confirmation messages are sent automatically when Resend is configured.

## Verification

- Backend: `npm test`
- Frontend production bundle: from `client`, `npm run build`
