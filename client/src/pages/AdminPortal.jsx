import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { io } from 'socket.io-client';
import PasswordField from '../components/PasswordField.jsx';
import { apiRequest, clearStaffSession, getStoredStaff, saveStaffSession } from '../lib/api.js';
import { uploadImageToCloudinary } from '../lib/cloudinary.js';

const roles = {
  CRM: ['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'CONSULTANT', 'CUSTOMER_SUPPORT', 'RESERVATION_OFFICER', 'FINANCE_OFFICER'],
  CONTENT: ['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'CONTENT_MANAGER'],
  ADMIN: ['SUPER_ADMIN', 'ADMIN'],
  STAFF: ['SUPER_ADMIN'],
  CHAT: ['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'CUSTOMER_SUPPORT', 'CONSULTANT', 'RESERVATION_OFFICER'],
};

const navItems = [
  { id: 'dashboard', label: 'Overview', icon: '⌂' },
  { id: 'enquiries', label: 'Enquiries', icon: '✉', roles: roles.CRM },
  { id: 'requests', label: 'Service requests', icon: '▣', roles: roles.CRM },
  { id: 'customers', label: 'Customers', icon: '♙', roles: roles.CRM },
  { id: 'chat', label: 'Live chat', icon: '☏', roles: roles.CHAT },
  { id: 'services', label: 'Service catalogue', icon: '✦', roles: roles.CONTENT },
  { id: 'service-categories', label: 'Service categories', icon: '◇', roles: roles.CONTENT },
  { id: 'content', label: 'Website content', icon: '▤', roles: roles.CONTENT },
  { id: 'destinations', label: 'Destinations', icon: '◎', roles: roles.CONTENT },
  { id: 'opportunities', label: 'Opportunities', icon: '↗', roles: roles.CONTENT },
  { id: 'promotions', label: 'Promotions', icon: '◇', roles: roles.CONTENT },
  { id: 'hotels', label: 'Hotels', icon: '⌂', roles: roles.CONTENT },
  { id: 'lounges', label: 'Lounges', icon: '◈', roles: roles.CONTENT },
  { id: 'staff', label: 'Staff', icon: '♧', roles: roles.STAFF },
  { id: 'notifications', label: 'Notifications', icon: '♢' },
  { id: 'reports', label: 'Reports', icon: '▥', roles: roles.CRM },
  { id: 'audit', label: 'Audit log', icon: '⌕', roles: roles.ADMIN },
  { id: 'settings', label: 'Settings', icon: '⚙', roles: roles.ADMIN },
  { id: 'media', label: 'Media library', icon: '▧', roles: roles.CONTENT },
];

const collections = {
  services: { title: 'Services', path: '/admin/services', supportsSearch: true, primary: ['name', 'slug'] },
  'service-categories': { title: 'Service categories', path: '/admin/services/categories', primary: ['name', 'slug'] },
  destinations: { title: 'Destinations', path: '/admin/destinations', supportsSearch: true, primary: ['name', 'countryCode'] },
  opportunities: { title: 'Opportunities', path: '/admin/opportunities', supportsSearch: true, primary: ['title', 'type', 'country'] },
  promotions: { title: 'Promotions', path: '/admin/promotions', supportsSearch: true, primary: ['title', 'startsAt'] },
  hotels: { title: 'Hotels', path: '/admin/hotels', supportsSearch: true, primary: ['name', 'city', 'country'] },
  lounges: { title: 'Lounges', path: '/admin/lounges', supportsSearch: true, primary: ['name', 'airportCode', 'city'] },
  'blog-posts': { title: 'Blog posts', path: '/admin/blog-posts', supportsSearch: true, primary: ['title', 'slug'] },
  faqs: { title: 'FAQs', path: '/admin/faqs', supportsSearch: true, primary: ['question', 'slug'] },
  testimonials: { title: 'Testimonials', path: '/admin/testimonials', supportsSearch: true, primary: ['customerName', 'serviceName'] },
  pages: { title: 'Pages', path: '/admin/pages', supportsSearch: true, primary: ['title', 'slug'] },
  banners: { title: 'Banners', path: '/admin/banners', supportsSearch: true, primary: ['title', 'placement'] },
  'blog-categories': { title: 'Blog categories', path: '/admin/blog-categories', primary: ['name', 'slug'] },
  'faq-categories': { title: 'FAQ categories', path: '/admin/faq-categories', primary: ['name', 'slug'] },
  staff: { title: 'Staff accounts', path: '/admin/staff', supportsSearch: true, primary: ['firstName', 'lastName', 'email', 'role'] },
};

const contentSections = ['blog-posts', 'faqs', 'testimonials', 'pages', 'banners', 'blog-categories', 'faq-categories'];

const draftTemplates = {
  '/admin/services': {
    categoryId: '',
    name: '',
    slug: '',
    shortDescription: '',
    description: '',
    benefits: [],
    requirements: [],
    eligibility: '',
    requiredDocuments: [],
    processSteps: [],
    isPublished: false,
    isFeatured: false,
    sortOrder: 0,
  },
  '/admin/blog-posts': {
    categoryId: '',
    title: '',
    slug: '',
    excerpt: '',
    content: '',
    tags: [],
    featuredImageUrl: null,
    isPublished: false,
    isFeatured: false,
    sortOrder: 0,
  },
  '/admin/banners': {
    title: '',
    slug: '',
    subtitle: '',
    imageUrl: '',
    linkUrl: null,
    placement: 'HOMEPAGE_HERO',
    isPublished: false,
    isFeatured: false,
    sortOrder: 0,
  },
  '/admin/pages': {
    title: '',
    slug: '',
    summary: '',
    content: '',
    sections: [],
    isPublished: false,
    isFeatured: false,
    sortOrder: 0,
  },
  '/admin/opportunities': {
    type: 'SCHOLARSHIP', title: '', slug: '', country: '', organisation: '', imageUrl: null,
    description: '', eligibility: '', qualifications: '', requiredDocuments: [], deadline: null,
    applicationInstructions: '', externalUrl: null, isPublished: false, isFeatured: false, sortOrder: 0,
  },
  '/admin/hotels': {
    name: '', slug: '', description: '', country: '', city: '', address: '', facilities: [],
    roomTypes: [], imageUrls: [], priceFromKobo: null, currency: 'NGN', contactPhone: '', contactEmail: '',
    isPublished: false, isFeatured: false, sortOrder: 0,
  },
  '/admin/lounges': {
    name: '', slug: '', description: '', country: '', city: '', airportCode: '', airportName: '', terminal: '',
    facilities: [], services: [], operatingHours: {}, imageUrls: [], priceFromKobo: null, currency: 'NGN',
    contactPhone: '', contactEmail: '', isPublished: false, isFeatured: false, sortOrder: 0,
  },
  '/admin/services/categories': { name: '', slug: '', description: '', sortOrder: 0 },
  '/admin/blog-categories': { name: '', slug: '', description: '', sortOrder: 0 },
  '/admin/faq-categories': { name: '', slug: '', description: '', sortOrder: 0 },
  '/admin/staff': { firstName: '', lastName: '', email: '', phone: '', password: '', role: 'CUSTOMER_SUPPORT', isActive: true },
};

const collectionHelp = {
  '/admin/services': 'Add a service by selecting its category ID, completing the fields, and setting isPublished to true. Published services appear on the website.',
  '/admin/services/categories': 'Create the categories used to organize services. Use a short name and URL-friendly slug.',
  '/admin/faq-categories': 'Create the topics used to organize frequently asked questions.',
  '/admin/blog-categories': 'Create the topics used to organize travel articles.',
  '/admin/staff': 'Create staff accounts, approve pending staff registrations, and set each staff member’s service specialties.',
  '/admin/blog-posts': 'Publish a travel insight by setting its category ID, title, slug, excerpt, content, and isPublished to true.',
  '/admin/banners': 'To update the homepage hero, select a banner image from your device, choose its placement, and publish it.',
  '/admin/pages': 'Published pages can be shown in the public travel guide area. Use a unique slug for each page.',
  '/admin/opportunities': 'Add scholarships, study, work, or training opportunities. Select a cover image from your device, add the application link and deadline, then publish it.',
  '/admin/hotels': 'Add a hotel and room types. Select hotel photos from your device. Published hotels appear in public listings and can receive booking requests.',
  '/admin/lounges': 'Add airport lounge details and facilities. Select lounge photos from your device. Published lounges appear publicly and can receive reservation requests.',
};

const structuredFields = {
  '/admin/services': [
    { name: 'categoryId', label: 'Service category', type: 'category', source: '/admin/services/categories', createPath: '/admin/services/categories', required: true },
    { name: 'name', label: 'Service name', required: true },
    { name: 'slug', label: 'URL slug', required: true },
    { name: 'shortDescription', label: 'Short description', type: 'textarea' },
    { name: 'description', label: 'Full description', type: 'textarea', required: true },
    { name: 'benefits', label: 'Benefits (one per line)', type: 'list' },
    { name: 'requirements', label: 'Requirements (one per line)', type: 'list' },
    { name: 'eligibility', label: 'Eligibility', type: 'textarea' },
    { name: 'requiredDocuments', label: 'Required documents (one per line)', type: 'list' },
    { name: 'processSteps', label: 'Process steps (one per line)', type: 'list' },
    { name: 'isPublished', label: 'Publish on the website', type: 'checkbox' },
    { name: 'isFeatured', label: 'Feature this service', type: 'checkbox' },
    { name: 'sortOrder', label: 'Display order', type: 'number' },
  ],
  '/admin/blog-posts': [
    { name: 'categoryId', label: 'Blog category', type: 'category', source: '/admin/blog-categories', createPath: '/admin/blog-categories', required: true },
    { name: 'title', label: 'Post title', required: true },
    { name: 'slug', label: 'URL slug', required: true },
    { name: 'excerpt', label: 'Short preview', type: 'textarea', required: true },
    { name: 'content', label: 'Post content', type: 'textarea', required: true },
    { name: 'tags', label: 'Tags (one per line)', type: 'list' },
    { name: 'featuredImageUrl', label: 'Featured image', type: 'image', nullable: true },
    { name: 'isPublished', label: 'Publish on the website', type: 'checkbox' },
    { name: 'isFeatured', label: 'Feature this post', type: 'checkbox' },
    { name: 'sortOrder', label: 'Display order', type: 'number' },
  ],
  '/admin/banners': [
    { name: 'title', label: 'Banner title', required: true },
    { name: 'slug', label: 'URL slug', required: true },
    { name: 'subtitle', label: 'Supporting text', type: 'textarea' },
    { name: 'imageUrl', label: 'Banner image', type: 'image', required: true },
    { name: 'linkUrl', label: 'Click-through URL', type: 'url', nullable: true },
    { name: 'placement', label: 'Website placement', type: 'select', options: ['HOMEPAGE_HERO', 'HOMEPAGE_PROMOTION', 'GENERAL'] },
    { name: 'startsAt', label: 'Start date and time', type: 'datetime' },
    { name: 'endsAt', label: 'End date and time', type: 'datetime' },
    { name: 'isPublished', label: 'Publish on the website', type: 'checkbox' },
    { name: 'isFeatured', label: 'Feature this banner', type: 'checkbox' },
    { name: 'sortOrder', label: 'Display order', type: 'number' },
  ],
  '/admin/pages': [
    { name: 'title', label: 'Page title', required: true },
    { name: 'slug', label: 'URL slug', required: true },
    { name: 'summary', label: 'Short summary', type: 'textarea' },
    { name: 'content', label: 'Page content', type: 'textarea', required: true },
    { name: 'sections', label: 'Extra page sections (one heading | body per line)', type: 'sections' },
    { name: 'isPublished', label: 'Publish on the website', type: 'checkbox' },
    { name: 'isFeatured', label: 'Feature this page', type: 'checkbox' },
    { name: 'sortOrder', label: 'Display order', type: 'number' },
  ],
  '/admin/faqs': [
    { name: 'categoryId', label: 'FAQ category', type: 'category', source: '/admin/faq-categories', createPath: '/admin/faq-categories', required: true },
    { name: 'question', label: 'Question', type: 'textarea', required: true },
    { name: 'slug', label: 'URL slug', required: true },
    { name: 'answer', label: 'Answer', type: 'textarea', required: true },
    { name: 'isPublished', label: 'Publish on the website', type: 'checkbox' },
    { name: 'sortOrder', label: 'Display order', type: 'number' },
  ],
  '/admin/testimonials': [
    { name: 'customerName', label: 'Customer name', required: true },
    { name: 'slug', label: 'URL slug', required: true },
    { name: 'displayName', label: 'Public display name', nullable: true },
    { name: 'serviceName', label: 'Related service', nullable: true },
    { name: 'quote', label: 'Testimonial', type: 'textarea', required: true },
    { name: 'rating', label: 'Rating (1–5)', type: 'number', nullable: true },
    { name: 'imageUrl', label: 'Photo', type: 'image', nullable: true },
    { name: 'isApproved', label: 'Approve testimonial', type: 'checkbox' },
    { name: 'isPublished', label: 'Publish on the website', type: 'checkbox' },
    { name: 'isFeatured', label: 'Feature this testimonial', type: 'checkbox' },
    { name: 'sortOrder', label: 'Display order', type: 'number' },
  ],
  '/admin/opportunities': [
    { name: 'type', label: 'Opportunity type', type: 'select', options: ['SCHOLARSHIP', 'JOB', 'STUDY', 'WORK', 'INTERNSHIP', 'TRAINING', 'TRAVEL', 'OTHER'] },
    { name: 'title', label: 'Title', required: true },
    { name: 'slug', label: 'URL slug', required: true },
    { name: 'country', label: 'Country' },
    { name: 'organisation', label: 'Organisation' },
    { name: 'imageUrl', label: 'Cover image', type: 'image', nullable: true },
    { name: 'description', label: 'Description', type: 'textarea', required: true },
    { name: 'eligibility', label: 'Eligibility', type: 'textarea' },
    { name: 'qualifications', label: 'Qualifications', type: 'textarea' },
    { name: 'requiredDocuments', label: 'Required documents (one per line)', type: 'list' },
    { name: 'deadline', label: 'Application deadline', type: 'datetime', nullable: true },
    { name: 'applicationInstructions', label: 'Application instructions', type: 'textarea' },
    { name: 'externalUrl', label: 'Application link', type: 'url', nullable: true },
    { name: 'isPublished', label: 'Publish on the website', type: 'checkbox' },
    { name: 'isFeatured', label: 'Feature this opportunity', type: 'checkbox' },
    { name: 'sortOrder', label: 'Display order', type: 'number' },
  ],
  '/admin/hotels': [
    { name: 'name', label: 'Hotel name', required: true },
    { name: 'slug', label: 'URL slug', required: true },
    { name: 'description', label: 'Description', type: 'textarea', required: true },
    { name: 'country', label: 'Country', required: true },
    { name: 'city', label: 'City', required: true },
    { name: 'address', label: 'Address' },
    { name: 'facilities', label: 'Facilities (one per line)', type: 'list' },
    { name: 'roomTypes', label: 'Room types (one room per line: name | description | amenity, amenity)', type: 'rooms' },
    { name: 'imageUrls', label: 'Hotel photos', type: 'images' },
    { name: 'priceFromKobo', label: 'Starting price (kobo)', type: 'number', nullable: true },
    { name: 'currency', label: 'Currency', type: 'select', options: ['NGN', 'USD', 'GBP', 'EUR'] },
    { name: 'contactPhone', label: 'Contact phone' },
    { name: 'contactEmail', label: 'Contact email', type: 'email', nullable: true },
    { name: 'isPublished', label: 'Publish on the website', type: 'checkbox' },
    { name: 'isFeatured', label: 'Feature this hotel', type: 'checkbox' },
    { name: 'sortOrder', label: 'Display order', type: 'number' },
  ],
  '/admin/lounges': [
    { name: 'name', label: 'Lounge name', required: true },
    { name: 'slug', label: 'URL slug', required: true },
    { name: 'description', label: 'Description', type: 'textarea', required: true },
    { name: 'airportCode', label: 'Airport code', required: true },
    { name: 'airportName', label: 'Airport name' },
    { name: 'terminal', label: 'Terminal' },
    { name: 'city', label: 'City', required: true },
    { name: 'country', label: 'Country', required: true },
    { name: 'facilities', label: 'Facilities (one per line)', type: 'list' },
    { name: 'services', label: 'Services (one per line)', type: 'list' },
    { name: 'operatingHours', label: 'Operating hours (one day | hours per line)', type: 'hours' },
    { name: 'imageUrls', label: 'Lounge photos', type: 'images' },
    { name: 'priceFromKobo', label: 'Starting price (kobo)', type: 'number', nullable: true },
    { name: 'currency', label: 'Currency', type: 'select', options: ['NGN', 'USD', 'GBP', 'EUR'] },
    { name: 'contactPhone', label: 'Contact phone' },
    { name: 'contactEmail', label: 'Contact email', type: 'email', nullable: true },
    { name: 'isPublished', label: 'Publish on the website', type: 'checkbox' },
    { name: 'isFeatured', label: 'Feature this lounge', type: 'checkbox' },
    { name: 'sortOrder', label: 'Display order', type: 'number' },
  ],
  '/admin/services/categories': [
    { name: 'name', label: 'Category name', required: true }, { name: 'slug', label: 'URL slug', required: true },
    { name: 'description', label: 'Description', type: 'textarea' }, { name: 'sortOrder', label: 'Display order', type: 'number' },
  ],
  '/admin/blog-categories': [
    { name: 'name', label: 'Category name', required: true }, { name: 'slug', label: 'URL slug', required: true },
    { name: 'description', label: 'Description', type: 'textarea' }, { name: 'sortOrder', label: 'Display order', type: 'number' },
  ],
  '/admin/faq-categories': [
    { name: 'name', label: 'Category name', required: true }, { name: 'slug', label: 'URL slug', required: true },
    { name: 'description', label: 'Description', type: 'textarea' }, { name: 'sortOrder', label: 'Display order', type: 'number' },
  ],
  '/admin/staff': [
    { name: 'firstName', label: 'First name', required: true }, { name: 'lastName', label: 'Last name', required: true },
    { name: 'email', label: 'Work email', type: 'email', required: true }, { name: 'phone', label: 'Phone', nullable: true },
    { name: 'password', label: 'Temporary password (new staff only)', type: 'password' },
    { name: 'role', label: 'Staff role', type: 'select', options: ['ADMIN', 'MANAGER', 'CONSULTANT', 'CUSTOMER_SUPPORT', 'RESERVATION_OFFICER', 'FINANCE_OFFICER', 'CONTENT_MANAGER'] },
    { name: 'specialties', label: 'Service specialties (one per line)', type: 'list' },
    { name: 'isActive', label: 'Approved and active', type: 'checkbox' },
  ],
  '/admin/destinations': [
    { name: 'name', label: 'Destination name', required: true }, { name: 'slug', label: 'URL slug', required: true },
    { name: 'countryCode', label: 'Country code (2 letters)' }, { name: 'description', label: 'Description', type: 'textarea', required: true },
    { name: 'imageUrl', label: 'Destination photo', type: 'image' }, { name: 'flagUrl', label: 'Flag image', type: 'image' },
    { name: 'popularCities', label: 'Popular cities (one per line)', type: 'list' }, { name: 'attractions', label: 'Attractions (one per line)', type: 'list' },
    { name: 'visaInformation', label: 'Visa information', type: 'textarea' }, { name: 'travelRequirements', label: 'Travel requirements (one per line)', type: 'list' },
    { name: 'studyInformation', label: 'Study information', type: 'textarea' }, { name: 'workInformation', label: 'Work information', type: 'textarea' },
    { name: 'travelAdvisory', label: 'Travel advisory', type: 'textarea' }, { name: 'isPublished', label: 'Publish on website', type: 'checkbox' },
    { name: 'isFeatured', label: 'Feature this destination', type: 'checkbox' }, { name: 'sortOrder', label: 'Display order', type: 'number' },
  ],
  '/admin/promotions': [
    { name: 'title', label: 'Offer title', required: true }, { name: 'slug', label: 'URL slug', required: true },
    { name: 'description', label: 'Description', type: 'textarea', required: true }, { name: 'offerDetails', label: 'Offer details', type: 'textarea' },
    { name: 'termsAndConditions', label: 'Terms and conditions', type: 'textarea' }, { name: 'startsAt', label: 'Starts at', type: 'datetime', required: true },
    { name: 'endsAt', label: 'Ends at', type: 'datetime' }, { name: 'bannerUrl', label: 'Offer image', type: 'image' },
    { name: 'isPublished', label: 'Publish on website', type: 'checkbox' }, { name: 'isFeatured', label: 'Feature this offer', type: 'checkbox' },
    { name: 'sortOrder', label: 'Display order', type: 'number' },
  ],
};

function errorText(error) {
  if (error?.details?.length) return error.details.map((item) => `${item.field}: ${item.message}`).join(' · ');
  return error?.message || 'Something went wrong. Please try again.';
}

function PageTitle({ eyebrow, title, description, action }) {
  return <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div>{eyebrow && <p className="text-[10px] font-bold uppercase tracking-[.2em] text-gold">{eyebrow}</p>}<h1 className="display mt-2 text-3xl font-bold text-navy">{title}</h1>{description && <p className="mt-2 max-w-2xl text-sm text-navy/55">{description}</p>}</div>{action}</div>;
}

function Loading({ label = 'Loading...' }) {
  return <div className="rounded-xl bg-white px-5 py-8 text-sm text-navy/55">{label}</div>;
}

function Notice({ message, error = false }) {
  if (!message) return null;
  return <p role={error ? 'alert' : 'status'} className={`mb-4 rounded-xl px-4 py-3 text-sm ${error ? 'bg-red-50 text-red-800' : 'bg-emerald-50 text-emerald-800'}`}>{message}</p>;
}

export function StaffLogin() {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  if (sessionStorage.getItem('swiftlux.accessToken')) return <Navigate to="/admin" replace />;
  async function submit(event) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    setBusy(true);
    setError('');
    try {
      const response = await apiRequest('/auth/login', { method: 'POST', auth: false, body: { email: values.get('email'), password: values.get('password') } });
      saveStaffSession(response);
      navigate('/admin', { replace: true });
    } catch (loginError) {
      setError(errorText(loginError));
    } finally {
      setBusy(false);
    }
  }
  return <main className="grid min-h-screen place-items-center bg-navy px-5 py-12"><div className="w-full max-w-md rounded-3xl bg-white p-7 shadow-2xl sm:p-10"><Link to="/" className="display text-sm font-extrabold tracking-[.16em] text-navy">SWIFTLUX <span className="text-gold">CONSULT LTD</span></Link><p className="mt-9 text-[10px] font-bold uppercase tracking-[.2em] text-gold">Staff workspace</p><h1 className="display mt-2 text-3xl font-bold text-navy">Welcome back</h1><p className="mt-2 text-sm text-navy/55">Sign in to manage enquiries, customer records, and travel requests.</p><Notice message={error} error /><form onSubmit={submit} className="mt-7 space-y-4"><label className="block text-xs font-bold text-navy">Work email<input autoComplete="username" required type="email" name="email" className="mt-2 w-full rounded-xl border border-navy/15 px-4 py-3 text-sm font-normal outline-none focus:border-gold focus:ring-2 focus:ring-gold/20" placeholder="you@swiftlux.com" /></label><PasswordField label="Password" autoComplete="current-password" required name="password" placeholder="Your password" inputClassName="outline-none focus:border-gold focus:ring-2 focus:ring-gold/20" /><button disabled={busy} className="flash-cta w-full rounded-full px-5 py-3.5 text-sm font-bold text-navy disabled:opacity-60">{busy ? 'Signing in...' : 'Sign in to workspace'}</button></form><p className="mt-5 text-center text-[10px] text-navy/45">Staff access only. Customer accounts are not required.</p><p className="mt-3 text-center text-[10px] text-navy/45">New staff member? <Link to="/staff/register" className="font-bold text-gold">Request an account</Link></p></div></main>;
}

function AdminFrame({ staff, section, children, onLogout }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const allowed = navItems.filter((item) => !item.roles || item.roles.includes(staff.role));
  const title = navItems.find((item) => item.id === section)?.label || 'Overview';
  const sidebar = <><div className="border-b border-white/10 px-5 py-5"><Link to="/admin" className="display text-sm font-extrabold tracking-[.14em] text-white">SWIFTLUX <span className="text-gold">ADMIN</span></Link><p className="mt-2 text-[10px] text-white/45">Operations workspace</p></div><div className="flex items-center gap-3 border-b border-white/10 px-5 py-4"><span className="grid size-10 place-items-center rounded-full bg-gold text-sm font-bold text-navy">{staff.firstName?.[0] || 'S'}</span><div className="min-w-0"><p className="truncate text-xs font-semibold text-white">{staff.firstName} {staff.lastName}</p><p className="mt-1 truncate text-[10px] text-white/45">{staff.role?.replaceAll('_', ' ')}</p></div></div><nav className="flex-1 space-y-1 overflow-y-auto p-3">{allowed.map((item) => <Link key={item.id} to={`/admin/${item.id === 'dashboard' ? '' : item.id === 'service-categories' ? 'services/categories' : item.id}`} onClick={() => setMenuOpen(false)} className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-medium transition ${section === item.id ? 'bg-gold text-navy' : 'text-white/70 hover:bg-white/10 hover:text-white'}`}><span className="w-5 text-center text-sm">{item.icon}</span>{item.label}</Link>)}</nav><div className="border-t border-white/10 p-3"><Link className="block rounded-lg px-3 py-2.5 text-xs text-white/65 hover:bg-white/10" to="/">← View public website</Link><button className="mt-1 w-full rounded-lg px-3 py-2.5 text-left text-xs text-white/65 hover:bg-white/10" onClick={onLogout}>Sign out</button></div></>;
  return <div className="min-h-screen bg-[#f3f4f6] text-navy lg:flex"><aside className="hidden h-screen w-64 shrink-0 flex-col bg-[#071b35] lg:sticky lg:top-0 lg:flex">{sidebar}</aside>{menuOpen && <div className="fixed inset-0 z-40 flex lg:hidden"><button aria-label="Close menu" onClick={() => setMenuOpen(false)} className="absolute inset-0 bg-black/45" /><aside className="relative z-10 flex h-full w-72 flex-col bg-[#071b35]">{sidebar}</aside></div>}<div className="min-w-0 flex-1"><header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-navy/10 bg-white/95 px-4 backdrop-blur sm:px-8"><div className="flex items-center gap-3"><button className="grid size-9 place-items-center rounded-lg border border-navy/10 lg:hidden" onClick={() => setMenuOpen(true)} aria-label="Open menu">☰</button><span className="text-sm font-semibold">{title}</span></div><span className="hidden text-xs text-navy/50 sm:inline">{staff.firstName} {staff.lastName}</span></header><main className="mx-auto max-w-7xl p-4 sm:p-7 lg:p-9">{children}</main></div></div>;
}

function DashboardHome() {
  const [dashboard, setDashboard] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { apiRequest('/admin/dashboard').then((result) => setDashboard(result.data)).catch((problem) => setError(errorText(problem))); }, []);
  if (error) return <Notice message={error} error />;
  if (!dashboard) return <Loading label="Loading your workspace..." />;
  const metrics = [['Customers', dashboard.customers, 'customers'], ['New enquiries', dashboard.newEnquiries, 'enquiries'], ['Open requests', dashboard.openRequests, 'requests'], ['Active staff', dashboard.activeStaff, 'staff']];
  return <><PageTitle eyebrow="Staff workspace" title={`Good day, ${getStoredStaff()?.firstName || 'there'}`} description="Here is the current activity across SwiftLux enquiries and service requests." /><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{metrics.map(([label, value, link]) => <Link key={label} to={`/admin/${link}`} className="rounded-2xl border border-navy/5 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"><p className="text-xs font-medium text-navy/55">{label}</p><p className="display mt-3 text-3xl font-bold">{value ?? 0}</p><p className="mt-3 text-[10px] font-bold text-gold">Open {label.toLowerCase()} →</p></Link>)}</div><div className="mt-7 grid gap-6 xl:grid-cols-[1.3fr_.7fr]"><section className="rounded-2xl bg-white p-5 shadow-sm sm:p-6"><div className="flex items-center justify-between"><div><h2 className="display font-bold">Recent service requests</h2><p className="mt-1 text-xs text-navy/50">Latest activity from customers</p></div><Link className="text-xs font-bold text-gold" to="/admin/requests">See all →</Link></div><div className="mt-5 divide-y divide-navy/5">{dashboard.recentRequests?.map((request) => <Link key={request.id} to="/admin/requests" className="flex items-center justify-between gap-3 py-3"><div><p className="text-xs font-semibold">{request.reference}</p><p className="mt-1 text-[10px] text-navy/50">{request.type} · {new Date(request.createdAt).toLocaleDateString()}</p></div><span className="rounded-full bg-paper px-3 py-1.5 text-[9px] font-bold">{request.status?.replaceAll('_', ' ')}</span></Link>)}</div></section><section className="rounded-2xl bg-navy p-5 text-white shadow-sm sm:p-6"><p className="text-[10px] font-bold uppercase tracking-[.18em] text-gold">Quick access</p><h2 className="display mt-2 text-xl font-bold">Keep the day moving</h2><div className="mt-5 grid gap-2">{[['New enquiry inbox', '/admin/enquiries'], ['Service requests', '/admin/requests'], ['Customer records', '/admin/customers'], ['Open live chat', '/admin/chat']].map(([label, url]) => <Link key={url} to={url} className="rounded-xl border border-white/10 px-4 py-3 text-xs font-semibold text-white/85 transition hover:border-gold hover:bg-white/5">{label} <span className="float-right text-gold">↗</span></Link>)}</div></section></div></>;
}

function RequestDetails({ data }) {
  let parsedData = data;
  if (typeof parsedData === 'string') {
    try { parsedData = JSON.parse(parsedData); } catch { parsedData = { requestDetails: parsedData }; }
  }
  if (Array.isArray(parsedData)) {
    parsedData = Object.fromEntries(parsedData.map((value, index) => [`item${index + 1}`, value]));
  }
  if (!parsedData || typeof parsedData !== 'object') parsedData = {};
  const characterKeys = Object.keys(parsedData);
  if (characterKeys.length && characterKeys.every((key) => /^\d+$/.test(key))) {
    const serialized = characterKeys.sort((left, right) => Number(left) - Number(right)).map((key) => parsedData[key]).join('');
    try {
      const decoded = JSON.parse(serialized);
      if (decoded && typeof decoded === 'object') parsedData = Array.isArray(decoded)
        ? Object.fromEntries(decoded.map((value, index) => [`item${index + 1}`, value]))
        : decoded;
    } catch {
      // Leave actual numeric-key objects untouched if they are not serialized JSON.
    }
  }

  const labels = {
    hotelName: 'Hotel', loungeName: 'Lounge', location: 'City or location', airport: 'Airport or city',
    checkIn: 'Check-in', checkOut: 'Check-out', guestCount: 'Guests', roomCount: 'Rooms',
    roomPreference: 'Room preference', specialRequests: 'Special requests', reservationDate: 'Visit date',
    preferredTime: 'Preferred time', reservationType: 'Visit type', tripType: 'Trip type',
    departureDate: 'Departure date', returnDate: 'Return date', origin: 'From', destination: 'To',
    topic: 'Consultation topic', listing: 'Selected listing',
  };
  const humanize = (name) => labels[name] || name.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replaceAll('_', ' ').replace(/^./, (letter) => letter.toUpperCase());
  const displayValue = (value, name = '') => {
    if (value === null || value === undefined || value === '') return 'Not provided';
    if (typeof value === 'boolean') return value ? 'Yes' : 'No';
    if (Array.isArray(value)) return value.map((item) => displayValue(item)).join(', ');
    if (typeof value === 'object') return Object.entries(value).map(([key, item]) => `${humanize(key)}: ${displayValue(item, key)}`).join(' | ');
    if (typeof value === 'string' && /^(checkIn|checkOut|reservationDate|departureDate|returnDate)$/i.test(name) && /^\d{4}-\d{2}-\d{2}/.test(value)) {
      return value.slice(0, 10);
    }
    return String(value);
  };
  const entries = Object.entries(parsedData).filter(([, value]) => value !== null && value !== undefined && value !== '');
  if (!entries.length) return <p className="mt-4 rounded-xl bg-paper p-4 text-xs text-navy/50">No extra details provided.</p>;
  return <dl className="mt-4 grid gap-2 sm:grid-cols-2">{entries.map(([name, value]) => {
    return <div key={name} className="rounded-xl bg-paper p-3"><dt className="text-[9px] font-bold uppercase tracking-wide text-navy/45">{humanize(name)}</dt><dd className="mt-1 whitespace-pre-wrap break-words text-xs leading-5 text-navy/80">{displayValue(value, name)}</dd></div>;
  })}</dl>;
}

function WorkQueue({ kind }) {
  const navigate = useNavigate();
  const isEnquiry = kind === 'enquiries';
  const path = isEnquiry ? '/admin/enquiries' : '/admin/requests';
  const title = isEnquiry ? 'Enquiry inbox' : 'Service requests';
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [selected, setSelected] = useState(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [staffOptions, setStaffOptions] = useState([]);
  async function load() {
    setBusy(true); setError('');
    try {
      const result = await apiRequest(path, { query: { page, limit: 20, search: search || undefined, status: status || undefined } });
      setRows(result.data || []); setPagination(result.pagination || null);
    } catch (problem) { setError(errorText(problem)); }
    finally { setBusy(false); }
  }
  useEffect(() => { load(); }, [path, page, status]);
  useEffect(() => { apiRequest('/admin/staff', { query: { limit: 100, isActive: 'true' } }).then((result) => setStaffOptions(result.data || [])).catch(() => setStaffOptions([])); }, []);
  async function openRecord(row) {
    setSelected(null); setError('');
    try { const result = await apiRequest(`${path}/${row.id}`); setSelected(result.data); }
    catch (problem) { setError(errorText(problem)); }
  }
  async function startCustomerChat() {
    if (!selected || !isEnquiry) return;
    try {
      const result = await apiRequest(`/admin/enquiries/${selected.id}/chat`, { method: 'POST' });
      navigate(`/admin/chat?conversation=${encodeURIComponent(result.data.id)}`);
    } catch (problem) { setError(errorText(problem)); }
  }
  async function updateRecord(event) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const patch = { status: values.get('status') };
    const assignedTo = String(values.get('assignedTo') || '').trim();
    if (assignedTo !== undefined) patch.assignedTo = assignedTo || null;
    const followUpAt = values.get('followUpAt');
    if (followUpAt) patch.followUpAt = new Date(followUpAt).toISOString();
    const note = String(values.get('note') || '').trim();
    if (note) patch.note = note;
    if (!isEnquiry) {
      patch.isPaid = values.get('isPaid') === 'on';
      const externalReference = String(values.get('externalReference') || '').trim();
      if (externalReference) patch.externalReference = externalReference;
    }
    try {
      const result = await apiRequest(`${path}/${selected.id}`, { method: 'PATCH', body: patch });
      setSelected(result.data); setNotice(result.emailSent === false ? 'Record updated, but the customer email could not be sent.' : 'Record updated.'); setError(''); await load();
    } catch (problem) { setError(errorText(problem)); }
  }
  const statuses = ['NEW', 'PENDING', 'ASSIGNED', 'IN_PROGRESS', 'AWAITING_CUSTOMER', 'AWAITING_PROVIDER', 'CONFIRMED', 'COMPLETED', 'CANCELLED', 'REJECTED', 'RESOLVED', 'CLOSED'];
  return <><PageTitle eyebrow="Customer operations" title={title} description={isEnquiry ? 'Review incoming enquiries, assign follow-up, and keep customer conversations moving.' : 'Track flight, hotel, lounge, and consultation requests from intake to completion.'} /><Notice message={notice} /><Notice message={error} error /><div className="grid gap-5 xl:grid-cols-[1fr_1.05fr]"><section className="rounded-2xl bg-white p-4 shadow-sm sm:p-5"><form className="flex gap-2" onSubmit={(event) => { event.preventDefault(); setPage(1); load(); }}><input value={search} onChange={(event) => setSearch(event.target.value)} className="min-w-0 flex-1 rounded-lg border border-navy/10 px-3 py-2.5 text-xs outline-none focus:border-gold" placeholder="Search reference, customer, or message" /><button className="rounded-lg bg-navy px-4 text-xs font-bold text-white">Search</button></form><div className="mt-3 flex items-center justify-between"><select className="rounded-lg border border-navy/10 px-3 py-2 text-xs" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}><option value="">All statuses</option>{statuses.map((value) => <option key={value} value={value}>{value.replaceAll('_', ' ')}</option>)}</select><button onClick={load} className="text-xs font-bold text-gold">Refresh ↻</button></div>{busy ? <Loading /> : <div className="mt-4 space-y-2">{rows.map((row) => <button type="button" onClick={() => openRecord(row)} key={row.id} className={`w-full rounded-xl border p-3 text-left transition hover:border-gold ${selected?.id === row.id ? 'border-gold bg-[#fffaf0]' : 'border-navy/5 bg-paper/50'}`}><span className="flex items-center justify-between gap-2"><span className="truncate text-xs font-bold">{row.reference || row.subject || row.id}</span><span className="shrink-0 rounded-full bg-white px-2 py-1 text-[9px] font-bold">{row.status?.replaceAll('_', ' ')}</span></span><span className="mt-2 flex justify-between gap-2 text-[10px] text-navy/55"><span className="truncate">{row.customer ? `${row.customer.firstName} ${row.customer.lastName}` : row.category || row.type}</span><span>{new Date(row.createdAt).toLocaleDateString()}</span></span></button>)}{!rows.length && <p className="py-8 text-center text-xs text-navy/50">No records found.</p>}</div>}<div className="mt-4 flex justify-between border-t border-navy/5 pt-3 text-xs"><button disabled={page <= 1} onClick={() => setPage((value) => value - 1)} className="font-semibold disabled:opacity-30">← Previous</button><span className="text-navy/50">Page {pagination?.page || page} of {pagination?.totalPages || 1}</span><button disabled={!pagination || page >= pagination.totalPages} onClick={() => setPage((value) => value + 1)} className="font-semibold disabled:opacity-30">Next →</button></div></section><section className="rounded-2xl bg-white p-4 shadow-sm sm:p-5">{!selected ? <div className="grid min-h-72 place-items-center text-center"><div><span className="text-3xl text-gold">◈</span><h2 className="display mt-3 font-bold">Select a record</h2><p className="mt-1 text-xs text-navy/50">Choose a row to review details and update its status.</p></div></div> : <><div className="flex items-start justify-between gap-3 border-b border-navy/5 pb-4"><div><p className="text-[10px] font-bold uppercase tracking-widest text-gold">{selected.reference}</p><h2 className="display mt-1 text-xl font-bold">{selected.customer?.firstName} {selected.customer?.lastName}</h2><p className="mt-1 text-xs text-navy/55">{selected.customer?.email} {selected.customer?.phone ? `· ${selected.customer.phone}` : ''}</p></div><span className="rounded-full bg-paper px-3 py-1.5 text-[9px] font-bold">{selected.type || selected.category}</span></div><RequestDetails data={isEnquiry ? { subject: selected.subject, message: selected.message, category: selected.category, createdAt: selected.createdAt } : selected.details} />{selected.notes?.length > 0 && <div className="mt-4"><h3 className="text-xs font-bold">Staff notes</h3><div className="mt-2 space-y-2">{selected.notes.map((note) => <p key={note.id} className="rounded-lg bg-paper p-3 text-xs leading-5">{note.content}</p>)}</div></div>}{isEnquiry && <button type="button" onClick={startCustomerChat} className="mt-4 rounded-full border border-gold px-4 py-2.5 text-xs font-bold text-navy hover:bg-[#fffaf0]">Start customer chat</button>}<form onSubmit={updateRecord} className="mt-5 grid gap-3 sm:grid-cols-2"><label className="text-[10px] font-bold">Status<select name="status" defaultValue={selected.status} className="mt-1 w-full rounded-lg border border-navy/10 bg-white px-3 py-2.5 text-xs">{statuses.map((value) => <option key={value} value={value}>{value.replaceAll('_', ' ')}</option>)}</select></label><label className="text-[10px] font-bold">Assigned staff<select name="assignedTo" defaultValue={selected.assignedTo || ''} className="mt-1 w-full rounded-lg border border-navy/10 bg-white px-3 py-2.5 text-xs"><option value="">Unassigned</option>{staffOptions.map((person) => <option key={person.id} value={person.id}>{person.firstName} {person.lastName} | {(person.specialties || []).join(", ") || person.role.replaceAll("_", " ")}</option>)}</select></label><label className="text-[10px] font-bold">Follow-up<input name="followUpAt" type="datetime-local" defaultValue={selected.followUpAt ? new Date(selected.followUpAt).toISOString().slice(0, 16) : ''} className="mt-1 w-full rounded-lg border border-navy/10 px-3 py-2.5 text-xs" /></label>{!isEnquiry && <label className="flex items-center gap-2 rounded-lg bg-paper px-3 py-2 text-[10px] font-bold"><input type="checkbox" name="isPaid" defaultChecked={Boolean(selected.isPaid)} />Paid / receipt or ticket checked</label>}{!isEnquiry && <label className="text-[10px] font-bold">External reference<input name="externalReference" defaultValue={selected.externalReference || ''} className="mt-1 w-full rounded-lg border border-navy/10 px-3 py-2.5 text-xs" /></label>}<label className="text-[10px] font-bold sm:col-span-2">Add staff note<textarea name="note" rows="2" className="mt-1 w-full rounded-lg border border-navy/10 px-3 py-2.5 text-xs" placeholder="Internal follow-up note" /></label><button className="flash-cta rounded-full px-4 py-3 text-xs font-bold text-navy sm:col-span-2">Save changes</button></form></>}</section></div></>;
}

function CustomersPage() {
  const [search, setSearch] = useState(''); const [rows, setRows] = useState([]); const [selected, setSelected] = useState(null); const [error, setError] = useState(''); const [notice, setNotice] = useState('');
  async function load() { try { const result = await apiRequest('/admin/customers', { query: { search, limit: 50 } }); setRows(result.data || []); setError(''); } catch (problem) { setError(errorText(problem)); } }
  useEffect(() => { load(); }, []);
  async function openCustomer(id) { try { const result = await apiRequest(`/admin/customers/${id}`); setSelected(result.data); } catch (problem) { setError(errorText(problem)); } }
  async function saveCustomer(event) { event.preventDefault(); const values = new FormData(event.currentTarget); try { const result = await apiRequest(`/admin/customers/${selected.id}`, { method: 'PATCH', body: { firstName: values.get('firstName'), lastName: values.get('lastName'), email: values.get('email'), phone: values.get('phone') || null } }); setSelected(result.data); setNotice('Customer record saved.'); await load(); } catch (problem) { setError(errorText(problem)); } }
  return <><PageTitle eyebrow="Customer records" title="Customers" description="Find and update customer profiles created from public enquiries and service requests. No customer account is required." /><Notice message={error} error /><Notice message={notice} /><div className="grid gap-5 lg:grid-cols-[.8fr_1.2fr]"><section className="rounded-2xl bg-white p-4 shadow-sm"><form className="flex gap-2" onSubmit={(event) => { event.preventDefault(); load(); }}><input value={search} onChange={(event) => setSearch(event.target.value)} className="min-w-0 flex-1 rounded-lg border border-navy/10 px-3 py-2.5 text-xs" placeholder="Name, email, or phone" /><button className="rounded-lg bg-navy px-4 text-xs font-bold text-white">Search</button></form><div className="mt-4 space-y-2">{rows.map((customer) => <button key={customer.id} onClick={() => openCustomer(customer.id)} className={`w-full rounded-xl border p-3 text-left ${selected?.id === customer.id ? 'border-gold bg-[#fffaf0]' : 'border-navy/5 hover:border-gold'}`}><p className="text-xs font-bold">{customer.firstName} {customer.lastName}</p><p className="mt-1 text-[10px] text-navy/55">{customer.email}</p><p className="mt-1 text-[10px] text-navy/45">{customer.phone || 'No phone number'} · added {new Date(customer.createdAt).toLocaleDateString()}</p></button>)}{!rows.length && <p className="py-8 text-center text-xs text-navy/50">No customer records found.</p>}</div></section><section className="rounded-2xl bg-white p-5 shadow-sm">{selected ? <><h2 className="display text-xl font-bold">Customer profile</h2><form onSubmit={saveCustomer} className="mt-5 grid gap-4 sm:grid-cols-2">{[['firstName', 'First name'], ['lastName', 'Last name'], ['email', 'Email'], ['phone', 'Phone']].map(([name, label]) => <label className="text-xs font-bold" key={name}>{label}<input name={name} defaultValue={selected[name] || ''} type={name === 'email' ? 'email' : 'text'} className="mt-2 w-full rounded-lg border border-navy/10 px-3 py-2.5 text-sm font-normal" /></label>)}<button className="flash-cta rounded-full px-5 py-3 text-sm font-bold sm:col-span-2">Save customer record</button></form><p className="mt-5 border-t border-navy/5 pt-4 text-[10px] text-navy/45">Customer record ID: {selected.id}</p></> : <div className="grid min-h-64 place-items-center text-center"><p className="text-xs text-navy/50">Select a customer to view and edit their contact details.</p></div>}</section></div></>;
}

function normalizeList(result) {
  return Array.isArray(result.data) ? result.data : result.data ? [result.data] : [];
}

function editableRecord(record) {
  const omit = new Set(['id', 'createdAt', 'updatedAt', 'archivedAt', 'publishedAt', 'category', 'assignee', 'customer', 'notes', 'messages', 'statusHistory', 'uploader']);
  return Object.fromEntries(Object.entries(record || {}).filter(([key]) => !omit.has(key)));
}

function makeSlug(value) {
  return String(value || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function CollectionWorkbench({ config }) {
  const [rows, setRows] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [editor, setEditor] = useState('{}');
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [categoryOptions, setCategoryOptions] = useState([]);
  const [mediaOptions, setMediaOptions] = useState([]);
  const [uploading, setUploading] = useState(false);
  const fields = structuredFields[config.path] || [];
  const editorValues = (() => {
    try {
      return JSON.parse(editor);
    } catch {
      return {};
    }
  })();

  async function load() {
    setBusy(true);
    setError('');
    try {
      const result = await apiRequest(config.path, {
        query: { limit: 100, search: config.supportsSearch ? search || undefined : undefined },
      });
      setRows(normalizeList(result));
    } catch (problem) {
      setError(errorText(problem));
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => { load(); }, [config.path]);

  useEffect(() => {
    const categoryField = fields?.find((field) => field.type === 'category');
    if (!categoryField) {
      setCategoryOptions([]);
      return;
    }
    apiRequest(categoryField.source)
      .then((result) => setCategoryOptions(normalizeList(result)))
      .catch((problem) => setError(errorText(problem)));
  }, [config.path]);

  useEffect(() => {
    apiRequest('/admin/media', { query: { limit: 100 } }).then((result) => setMediaOptions(result.data || [])).catch(() => setMediaOptions([]));
  }, []);

  function selectRecord(row) {
    setSelectedId(row.id);
    setEditor(JSON.stringify(editableRecord(row), null, 2));
    setNotice('');
  }

  function createNew() {
    setSelectedId('');
    setEditor(JSON.stringify(draftTemplates[config.path] || {}, null, 2));
    setNotice('New record: complete the required fields, then save.');
  }

  function updateField(name, value) {
    setEditor((currentEditor) => {
      let current;
      try { current = JSON.parse(currentEditor); } catch { current = {}; }
      const nextValue = typeof value === 'function' ? value(current[name]) : value;
      const next = { ...current, [name]: nextValue };
      if (['title', 'question', 'name'].includes(name) && (!current.slug || current.slug === makeSlug(current[name]))) {
        next.slug = makeSlug(nextValue);
      }
      if (name === 'slug') next.slug = makeSlug(nextValue);
      return JSON.stringify(next, null, 2);
    });
  }

  function buildRequestBody() {
    const body = JSON.parse(editor);
    for (const field of fields || []) {
      const value = body[field.name];
      if (field.nullable && value === '') {
        body[field.name] = null;
      } else if (field.type === 'list' || field.type === 'images') {
        body[field.name] = Array.isArray(value)
          ? value
          : String(value || '').split(/\r?\n/).map((item) => item.trim()).filter(Boolean);
      } else if (field.type === 'json' && typeof value === 'string') {
        body[field.name] = JSON.parse(value || '[]');
      } else if (field.type === 'rooms') {
        body[field.name] = (Array.isArray(value) ? value : String(value || '').split(/\r?\n/).filter(Boolean))
          .map((room) => typeof room === 'string' ? room : `${room.name || ''} | ${room.description || ''} | ${(room.amenities || []).join(', ')}`)
          .map((room) => { const [name, description, amenities = ''] = room.split('|').map((part) => part.trim()); return { name, description, amenities: amenities.split(',').map((item) => item.trim()).filter(Boolean) }; })
          .filter((room) => room.name);
      } else if (field.type === 'hours') {
        body[field.name] = Object.fromEntries((Array.isArray(value) ? value : String(value || '').split(/\r?\n/).filter(Boolean))
          .map((line) => typeof line === 'string' ? line : `${line.day || ''} | ${line.hours || ''}`)
          .map((line) => line.split('|').map((part) => part.trim())).filter(([day, hours]) => day && hours));
      } else if (field.type === 'sections') {
        body[field.name] = (Array.isArray(value) ? value : String(value || '').split(/\r?\n/).filter(Boolean))
          .map((line, index) => typeof line === 'string' ? line : `${line.heading || ''} | ${line.body || ''}`)
          .map((line, index) => { const [heading = '', bodyText = ''] = line.split('|').map((part) => part.trim()); return { key: `section-${index + 1}`, heading, body: bodyText }; })
          .filter((section) => section.heading || section.body);
      } else if (field.type === 'keyValue') {
        body[field.name] = value && typeof value === 'object' && !Array.isArray(value) ? value : Object.fromEntries(String(value || '').split(/\r?\n/).filter(Boolean)
          .map((line) => line.split('|').map((part) => part.trim())).filter(([key, amount]) => key && amount));
      } else if (field.type === 'number' && value !== undefined) {
        body[field.name] = Number(value);
      } else if (field.type === 'datetime') {
        body[field.name] = value ? new Date(value).toISOString() : null;
      } else if (field.name === 'slug') {
        body.slug = makeSlug(value);
      }
    }
    if (fields?.some((field) => field.name === 'slug') && !body.slug) {
      body.slug = makeSlug(body.title || body.question || body.name);
      if (!body.slug) throw new TypeError('Enter a title, question, or name so a web address can be created.');
    }
    if (config.path === '/admin/staff') {
      if (selectedId) delete body.password;
      else if (!body.password) throw new TypeError('Set a temporary password for this new staff account.');
    }
    return body;
  }

  async function uploadImage(field, file) {
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const uploadedImage = await uploadImageToCloudinary(file);
      const result = await apiRequest('/admin/media', { method: 'POST', body: uploadedImage });
      setMediaOptions((current) => [result.data, ...current]);
      if (field.type === 'images') {
        updateField(field.name, (current) => [...new Set([...(Array.isArray(current) ? current : []), result.data.url])]);
      } else {
        updateField(field.name, result.data.url);
      }
      setNotice('Image uploaded and attached to this record.');
    } catch (problem) {
      setError(errorText(problem));
    } finally {
      setUploading(false);
    }
  }

  async function save(event) {
    event.preventDefault();
    setError('');
    try {
      const body = buildRequestBody();
      const result = await apiRequest(selectedId ? `${config.path}/${selectedId}` : config.path, {
        method: selectedId ? 'PATCH' : 'POST',
        body,
      });
      if (selectedId) {
        setEditor(JSON.stringify(editableRecord(result.data), null, 2));
        setNotice(result.data?.isPublished ? 'Changes saved and published on the website.' : 'Changes saved. Publish this record to show it on the website.');
      } else {
        setSelectedId('');
        setEditor(JSON.stringify(draftTemplates[config.path] || {}, null, 2));
        setNotice(body.isPublished ? 'Record created and published on the website.' : 'Record created. Publish it to show it on the website.');
      }
      await load();
    } catch (problem) {
      setError(problem instanceof SyntaxError
        ? 'Check the JSON values for arrays or nested fields.'
        : errorText(problem));
    }
  }

  async function archive() {
    if (!selectedId || !window.confirm('Remove this record from the public website? You can restore it later.')) return;
    try {
      await apiRequest(`${config.path}/${selectedId}`, { method: 'DELETE' });
      setSelectedId('');
      setEditor('{}');
      setNotice('Record removed from the public website.');
      await load();
    } catch (problem) {
      setError(errorText(problem));
    }
  }

  async function restoreRecord() {
    if (!selectedId) return;
    try {
      const result = await apiRequest(`${config.path}/${selectedId}`, { method: 'PATCH', body: { isActive: true } });
      setEditor(JSON.stringify(editableRecord(result.data), null, 2));
      setNotice('Record restored. Publish it to make it visible on the public website.');
      await load();
    } catch (problem) {
      setError(errorText(problem));
    }
  }

  function fieldValue(field) {
    const value = editorValues[field.name];
    if (field.type === 'list' || field.type === 'images') return Array.isArray(value) ? value.join('\n') : value || '';
    if (field.type === 'json') return typeof value === 'string' ? value : JSON.stringify(value || [], null, 2);
    if (field.type === 'rooms') return Array.isArray(value) ? value.map((room) => `${room.name || ''} | ${room.description || ''} | ${(room.amenities || []).join(', ')}`).join('\n') : value || '';
    if (field.type === 'hours') return value && typeof value === 'object' ? Object.entries(value).map(([day, hours]) => `${day} | ${hours}`).join('\n') : value || '';
    if (field.type === 'sections') return Array.isArray(value) ? value.map((section) => `${section.heading || ''} | ${section.body || ''}`).join('\n') : value || '';
    if (field.type === 'keyValue') return Object.entries(value || {}).map(([key, amount]) => `${key} | ${amount}`).join('\n');
    if (field.type === 'datetime' && value) return new Date(value).toISOString().slice(0, 16);
    return value ?? '';
  }

  function renderField(field) {
    if (field.type === 'checkbox') {
      return <label key={field.name} className="flex items-center gap-3 rounded-xl bg-paper px-4 py-3 text-xs font-semibold">
        <input type="checkbox" checked={Boolean(editorValues[field.name])} onChange={(event) => updateField(field.name, event.target.checked)} />
        {field.label}
      </label>;
    }

    const className = 'mt-2 w-full rounded-lg border border-navy/10 bg-white px-3 py-2.5 text-sm font-normal outline-none focus:border-gold';
    const value = fieldValue(field);
    let control;
    if (field.type === 'image' || field.type === 'images') {
      const images = field.type === 'images' ? (editorValues[field.name] || []) : [editorValues[field.name]].filter(Boolean);
      control = <div className="mt-2 rounded-xl border border-dashed border-navy/20 p-3">
        <input type="file" accept="image/jpeg,image/png,image/webp" multiple={field.type === 'images'} disabled={uploading} onChange={async (event) => { const files = Array.from(event.target.files || []); for (const file of files) await uploadImage(field, file); event.target.value = ''; }} className="block w-full text-xs file:mr-3 file:rounded-full file:border-0 file:bg-gold file:px-4 file:py-2 file:text-xs file:font-bold" />
        <p className="mt-2 text-[10px] font-normal text-navy/50">Select an image to upload it securely. The published image URL is saved automatically.</p>
        {images.map((url) => <div key={url} className="mt-2 flex items-center gap-3 rounded-lg bg-paper p-2"><img src={url} alt="Selected upload" className="size-12 rounded object-cover" /><span className="min-w-0 flex-1 truncate text-[10px] font-normal">{url.split('/').pop()}</span><button type="button" onClick={() => updateField(field.name, field.type === 'images' ? images.filter((item) => item !== url) : '')} className="text-xs font-bold text-red-700">Remove</button></div>)}
        {mediaOptions.length > 0 && <div className="mt-3"><p className="mb-2 text-[10px] font-semibold">Or use an image already in Media Library</p><div className="flex flex-wrap gap-2">{mediaOptions.slice(0, 12).map((asset) => <button type="button" key={asset.id} onClick={() => updateField(field.name, field.type === 'images' ? [...new Set([...images, asset.url])] : asset.url)} className="rounded-lg border border-navy/10 p-1 hover:border-gold" title={asset.originalFilename}><img src={asset.url} alt={asset.originalFilename} className="size-12 rounded object-cover" /></button>)}</div></div>}
      </div>;
    } else if (field.type === 'category') {
      control = <select required={field.required} value={value} onChange={(event) => updateField(field.name, event.target.value)} className={className}>
        <option value="">Choose a category</option>
        {categoryOptions.map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}
      </select>;
    } else if (field.type === 'select') {
      control = <select value={value} onChange={(event) => updateField(field.name, event.target.value)} className={className}>
        {field.options.map((option) => <option key={option} value={option}>{option.replace(/_/g, ' ')}</option>)}
      </select>;
    } else if (['textarea', 'list', 'json', 'rooms', 'hours', 'sections', 'keyValue'].includes(field.type)) {
      control = <textarea required={field.required} rows={field.type === 'json' ? 5 : ['list', 'images', 'rooms', 'hours', 'sections', 'keyValue'].includes(field.type) ? 4 : 5} value={value} onChange={(event) => updateField(field.name, event.target.value)} className={`${className} resize-y`} placeholder={field.type === 'list' ? 'One item per line' : field.type === 'rooms' ? 'Standard | Queen bed | Wi-Fi, breakfast' : field.type === 'hours' ? 'Monday | 08:00 - 18:00' : field.type === 'sections' ? 'Heading | Supporting text' : field.type === 'keyValue' ? 'City | 250000' : ''} />;
    } else {
      control = <input required={field.required} type={field.type === 'number' ? 'number' : field.type === 'datetime' ? 'datetime-local' : field.type === 'url' ? 'url' : field.type === 'email' ? 'email' : field.type === 'password' ? 'password' : 'text'} value={value} onChange={(event) => updateField(field.name, field.type === 'number' && event.target.value ? Number(event.target.value) : event.target.value)} className={className} />;
    }
    return <label key={field.name} className="block text-xs font-bold">{field.label}{control}
      {field.type === 'category' && <span className="mt-1 block font-normal text-navy/45">Need a new category? <Link to={field.createPath} className="font-semibold text-gold">Create one first</Link>.</span>}
    </label>;
  }

  const titleOf = (row) => config.primary.map((field) => row[field]).filter(Boolean).join(' · ') || row.id;
  return <>
    <PageTitle eyebrow="Content management" title={config.title} description={collectionHelp[config.path] || "Read and manage records through SwiftLux's protected content API. Set isPublished to true for content that should appear publicly."} action={<button onClick={createNew} className="flash-cta rounded-full px-5 py-3 text-xs font-bold text-navy">+ New record</button>} />
    <Notice message={error} error />
    <Notice message={notice} />
    <div className="grid gap-5 xl:grid-cols-[.8fr_1.2fr]">
      <section className="rounded-2xl bg-white p-4 shadow-sm">
        <div className="flex gap-2">
          {config.supportsSearch && <input value={search} onChange={(event) => setSearch(event.target.value)} className="min-w-0 flex-1 rounded-lg border border-navy/10 px-3 py-2.5 text-xs" placeholder={`Search ${config.title.toLowerCase()}`} onKeyDown={(event) => event.key === 'Enter' && load()} />}
        <button type="button" onClick={load} className="rounded-lg border border-navy/10 px-3 text-xs font-bold">Refresh ↻</button>
        </div>
        {busy ? <Loading /> : <div className="mt-4 max-h-[65vh] space-y-2 overflow-y-auto">
          {rows.map((row) => <button key={row.id} onClick={() => selectRecord(row)} className={`w-full rounded-xl border p-3 text-left transition ${selectedId === row.id ? 'border-gold bg-[#fffaf0]' : 'border-navy/5 hover:border-gold'}`}>
            <p className="truncate text-xs font-bold">{titleOf(row)}</p>
            <p className="mt-1 truncate text-[10px] text-navy/45">{row.isActive === false ? 'Removed from site' : typeof row.isPublished === 'boolean' ? (row.isPublished ? 'Published on website' : 'Draft') : 'Active'} | {row.slug || row.description || row.shortDescription || row.email || 'Record'}{row.isActive === false ? ' · Archived' : ''}</p>
          </button>)}
          {!rows.length && <p className="py-8 text-center text-xs text-navy/50">No records found.</p>}
        </div>}
      </section>
      <form onSubmit={save} className="rounded-2xl bg-white p-4 shadow-sm sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <div><h2 className="display font-bold">{selectedId ? 'Edit record' : 'Create record'}</h2><p className="mt-1 text-[10px] text-navy/50">{fields ? 'Complete the fields below. Drafts remain hidden until published.' : 'Use JSON fields that match this resource’s API schema.'}</p></div>
          {selectedId && <div className="flex gap-2">{editorValues.isActive === false && <button type="button" onClick={restoreRecord} className="rounded-lg border border-emerald-200 px-3 py-2 text-[10px] font-bold text-emerald-800 hover:bg-emerald-50">Restore</button>}<button type="button" onClick={archive} className="rounded-lg border border-red-200 px-3 py-2 text-[10px] font-bold text-red-700 hover:bg-red-50">Delete from site</button></div>}
        </div>
        {fields
          ? <div className="mt-4 grid max-h-[70vh] gap-4 overflow-y-auto pr-1 sm:grid-cols-2">{fields.filter((field) => !(config.path === '/admin/staff' && field.name === 'password' && selectedId)).map((field) => <div key={field.name} className={['description', 'content', 'answer', 'benefits', 'requirements', 'requiredDocuments', 'processSteps', 'tags', 'sections', 'roomTypes', 'operatingHours', 'imageUrls', 'specialties'].includes(field.name) ? 'sm:col-span-2' : ''}>{renderField(field)}</div>)}</div>
          : <textarea spellCheck="false" value={editor} onChange={(event) => setEditor(event.target.value)} className="mt-4 min-h-[410px] w-full rounded-xl border border-navy/10 bg-[#f8fafc] p-4 font-mono text-xs leading-5 outline-none focus:border-gold" aria-label="Resource record JSON" />}
        <button className="flash-cta mt-4 w-full rounded-full px-5 py-3 text-xs font-bold text-navy">{selectedId ? 'Save changes' : 'Create record'}</button>
      </form>
    </div>
  </>;
}

function ChatConsole() {
  const [rows, setRows] = useState([]); const [conversation, setConversation] = useState(null); const [messages, setMessages] = useState([]); const [connected, setConnected] = useState(false); const [error, setError] = useState(''); const [assignedTo, setAssignedTo] = useState(''); const [enquiryStatus, setEnquiryStatus] = useState(''); const [notice, setNotice] = useState(''); const [staffOptions, setStaffOptions] = useState([]); const [searchParams] = useSearchParams(); const socketRef = useRef(null);
  async function load() { try { const result = await apiRequest('/admin/chat/conversations', { query: { limit: 100 } }); setRows(result.data || []); } catch (problem) { setError(errorText(problem)); } }
  useEffect(() => { load(); return () => socketRef.current?.disconnect(); }, []);
  useEffect(() => { apiRequest('/admin/staff', { query: { limit: 100, isActive: 'true' } }).then((result) => setStaffOptions(result.data || [])).catch(() => setStaffOptions([])); }, []);
  async function open(row) { socketRef.current?.disconnect(); setConversation(null); setMessages([]); try { const result = await apiRequest(`/admin/chat/conversations/${row.id}`); const data = result.data; setConversation(data); setMessages(data.messages || []); setAssignedTo(data.assignedTo || ''); setEnquiryStatus(data.enquiry?.status || ''); const token = sessionStorage.getItem('swiftlux.accessToken'); const socket = io(import.meta.env.VITE_API_BASE_URL || undefined, { auth: { conversationId: data.id, accessToken: token } }); socketRef.current = socket; socket.on('connect', () => setConnected(true)); socket.on('disconnect', () => setConnected(false)); socket.on('connect_error', () => { setConnected(false); setError('Could not connect to this chat.'); }); socket.on('chat:message', (message) => setMessages((items) => items.some((item) => item.id === message.id) ? items : [...items, message])); setError(''); } catch (problem) { setError(errorText(problem)); } }
  useEffect(() => { const id = searchParams.get('conversation'); if (id) open({ id }); }, []);
  async function assign() { if (!conversation) return; try { const result = await apiRequest(`/admin/chat/conversations/${conversation.id}/assignee`, { method: 'PATCH', body: { assignedTo: assignedTo || null } }); setConversation(result.data); await load(); } catch (problem) { setError(errorText(problem)); } }
  async function closeConversation() { if (!conversation) return; try { const result = await apiRequest(`/admin/chat/conversations/${conversation.id}/close`, { method: 'PATCH' }); setConversation(result.data); setConnected(false); socketRef.current?.disconnect(); await load(); } catch (problem) { setError(errorText(problem)); } }
  async function saveEnquiryStatus() { if (!conversation?.enquiryId) return; try { await apiRequest(`/admin/enquiries/${conversation.enquiryId}`, { method: 'PATCH', body: { status: enquiryStatus } }); setNotice(`Enquiry ${conversation.enquiry?.reference || ''} updated to ${enquiryStatus.replaceAll('_', ' ').toLowerCase()}.`); } catch (problem) { setError(errorText(problem)); } }
  function send(event) { event.preventDefault(); const form = event.currentTarget; const message = String(new FormData(form).get('message') || '').trim(); if (!message || !socketRef.current?.connected) return; socketRef.current.emit('chat:message', { message }, (result) => { if (result.error) setError(result.error); else { setMessages((items) => items.some((item) => item.id === result.data.id) ? items : [...items, result.data]); form.reset(); } }); }
  return <><PageTitle eyebrow="Customer support" title="Live chat" description="Review visitor conversations, assign a teammate, and reply in real time." /><Notice message={error} error /><Notice message={notice} /><div className="grid min-h-[65vh] gap-4 lg:grid-cols-[.72fr_1.28fr]"><section className="rounded-2xl bg-white p-4 shadow-sm"><button onClick={load} className="mb-3 text-xs font-bold text-gold">Refresh conversations ↻</button><div className="space-y-2">{rows.map((row) => <button key={row.id} onClick={() => open(row)} className={`w-full rounded-xl border p-3 text-left ${conversation?.id === row.id ? 'border-gold bg-[#fffaf0]' : 'border-navy/5 hover:border-gold'}`}><span className="flex justify-between gap-2"><strong className="text-xs">{row.visitorName || 'Website visitor'}</strong><span className="text-[9px] text-navy/45">{row.status === 'CLOSED' ? '\u2705 Completed' : 'Open'}</span></span><span className="mt-1 block text-[10px] text-navy/55">{row.visitorEmail || 'No email shared'}</span><span className="mt-1 block text-[10px] font-semibold text-gold">Assigned to: {row.assignee ? row.assignee.firstName + ' ' + row.assignee.lastName : 'Unassigned'}</span></button>)}{!rows.length && <p className="py-8 text-center text-xs text-navy/50">No conversations yet.</p>}</div></section><section className="flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm">{!conversation ? <div className="grid flex-1 place-items-center text-xs text-navy/50">Select a conversation to view its messages.</div> : <><header className="flex flex-wrap items-center justify-between gap-3 border-b border-navy/5 p-4"><div><h2 className="text-xs font-bold">{conversation.visitorName || 'Website visitor'}</h2><p className="mt-1 text-[10px] text-navy/50">{connected ? 'Connected' : 'Disconnected'} · {conversation.visitorEmail || 'Anonymous visitor'}</p></div><div className="flex gap-2"><select value={assignedTo} onChange={(event) => setAssignedTo(event.target.value)} className="max-w-52 rounded-lg border border-navy/10 bg-white px-2 py-2 text-[10px]"><option value="">Unassigned</option>{staffOptions.map((person) => <option key={person.id} value={person.id}>{person.firstName} {person.lastName} | {(person.specialties || []).join(", ") || person.role.replaceAll("_", " ")}</option>)}</select><button onClick={assign} className="rounded-lg bg-navy px-3 text-[10px] font-bold text-white">Assign</button>{conversation.status === 'OPEN' && <button onClick={closeConversation} className="rounded-lg border border-navy/10 px-3 text-[10px] font-bold">Mark complete</button>}</div></header>{conversation.enquiryId && <div className="flex flex-wrap items-end gap-2 border-b border-navy/5 bg-[#fffaf0] p-4"><div className="mr-auto"><p className="text-[10px] font-bold uppercase text-gold">Linked enquiry {conversation.enquiry?.reference || ''}</p><p className="mt-1 text-[10px] text-navy/55">Set the outcome after the conversation.</p></div><select value={enquiryStatus} onChange={(event) => setEnquiryStatus(event.target.value)} className="rounded-lg border border-navy/10 bg-white px-3 py-2 text-[10px]">{['NEW', 'PENDING', 'ASSIGNED', 'IN_PROGRESS', 'AWAITING_CUSTOMER', 'AWAITING_PROVIDER', 'RESOLVED', 'CLOSED'].map((value) => <option key={value} value={value}>{value.replaceAll('_', ' ')}</option>)}</select><button onClick={saveEnquiryStatus} className="rounded-lg bg-navy px-3 py-2 text-[10px] font-bold text-white">Save outcome</button></div>}<div className="flex-1 space-y-3 overflow-y-auto bg-paper p-4">{messages.map((message) => <div key={message.id} className={`max-w-[80%] rounded-2xl p-3 text-xs leading-5 ${message.senderType === 'STAFF' ? 'ml-auto bg-navy text-white' : 'bg-white text-navy shadow-sm'}`}><p>{message.message}</p><time className="mt-1 block text-[9px] opacity-55">{new Date(message.createdAt).toLocaleString()}</time></div>)}</div>{conversation.status === 'OPEN' && <form onSubmit={send} className="flex gap-2 border-t border-navy/5 p-3"><input name="message" disabled={!connected} className="min-w-0 flex-1 rounded-full border border-navy/10 px-4 py-3 text-xs" placeholder={connected ? 'Reply to visitor...' : 'Connecting...'} /><button disabled={!connected} className="rounded-full bg-gold px-5 text-xs font-bold text-navy disabled:opacity-50">Send</button></form>}</>}</section></div></>;
}

function NotificationsPage() {
  const [rows, setRows] = useState([]); const [error, setError] = useState(''); const [notice, setNotice] = useState(''); const [unreadOnly, setUnreadOnly] = useState(false);
  const staff = getStoredStaff();
  const [staffOptions, setStaffOptions] = useState([]);
  async function load() { try { const result = await apiRequest('/notifications', { query: { limit: 100, unreadOnly: unreadOnly ? 'true' : 'false' } }); setRows(result.data || []); setError(''); } catch (problem) { setError(errorText(problem)); } }
  useEffect(() => { load(); const timer = window.setInterval(load, 30000); return () => window.clearInterval(timer); }, [unreadOnly]);
  useEffect(() => { apiRequest('/admin/staff', { query: { limit: 100, isActive: 'true' } }).then((result) => setStaffOptions(result.data || [])).catch(() => setStaffOptions([])); }, []);
  async function mark(id) { try { await apiRequest(`/notifications/${id}/read`, { method: 'PATCH' }); await load(); } catch (problem) { setError(errorText(problem)); } }
  async function markAll() { try { const result = await apiRequest('/notifications/read-all', { method: 'PATCH' }); setNotice(`${result.data.updatedCount} notifications marked read.`); await load(); } catch (problem) { setError(errorText(problem)); } }
  async function create(event) { event.preventDefault(); const values = new FormData(event.currentTarget); try { await apiRequest('/admin/notifications', { method: 'POST', body: { userId: values.get('userId'), type: values.get('type'), title: values.get('title'), message: values.get('message') } }); setNotice('Notification created.'); event.currentTarget.reset(); } catch (problem) { setError(errorText(problem)); } }
  const canCreate = ['SUPER_ADMIN', 'ADMIN'].includes(staff?.role);
  return <><PageTitle eyebrow="Your updates" title="Notifications" description="Staff notifications and assignment updates for your account." action={<button onClick={markAll} className="rounded-full border border-navy/10 bg-white px-4 py-2.5 text-xs font-bold">Mark all read</button>} /><Notice message={error} error /><Notice message={notice} />{canCreate && <form onSubmit={create} className="mb-6 grid gap-3 rounded-2xl bg-white p-5 shadow-sm sm:grid-cols-2"><div className="sm:col-span-2"><h2 className="display font-bold">Send a staff notification</h2><p className="mt-1 text-[10px] text-navy/50">Choose a staff member to receive this update.</p></div><label className="text-[10px] font-bold">Recipient<select required name="userId" className="mt-1 w-full rounded-lg border border-navy/10 bg-white px-3 py-2.5 text-xs"><option value="">Choose staff</option>{staffOptions.map((person) => <option key={person.id} value={person.id}>{person.firstName} {person.lastName} ? {person.role.replaceAll("_", " ")}</option>)}</select></label><label className="text-[10px] font-bold">Type<input required name="type" defaultValue="GENERAL" className="mt-1 w-full rounded-lg border border-navy/10 px-3 py-2.5 text-xs" /></label><label className="text-[10px] font-bold">Title<input required name="title" maxLength="180" className="mt-1 w-full rounded-lg border border-navy/10 px-3 py-2.5 text-xs" /></label><label className="text-[10px] font-bold">Message<input required name="message" maxLength="1000" className="mt-1 w-full rounded-lg border border-navy/10 px-3 py-2.5 text-xs" /></label><button className="w-fit rounded-full bg-navy px-5 py-2.5 text-xs font-bold text-white">Create notification</button></form>}<label className="mb-4 inline-flex items-center gap-2 text-xs"><input type="checkbox" checked={unreadOnly} onChange={(event) => setUnreadOnly(event.target.checked)} />Unread only</label><div className="space-y-3">{rows.map((row) => <article key={row.id} className={`rounded-2xl border bg-white p-5 ${row.readAt ? 'border-navy/5' : 'border-gold/50 shadow-sm'}`}><div className="flex items-start justify-between gap-4"><div><p className="text-[9px] font-bold uppercase tracking-wider text-gold">{row.type}</p><h2 className="mt-1 text-sm font-bold">{row.title}</h2><p className="mt-2 text-xs leading-5 text-navy/60">{row.message}</p><time className="mt-3 block text-[10px] text-navy/40">{new Date(row.createdAt).toLocaleString()}</time></div>{!row.readAt && <button onClick={() => mark(row.id)} className="shrink-0 text-xs font-bold text-gold">Mark read</button>}</div></article>)}{!rows.length && <p className="rounded-xl bg-white px-5 py-8 text-center text-xs text-navy/50">You are all caught up.</p>}</div></>;
}

function ReportsPage() {
  const [from, setFrom] = useState(''); const [to, setTo] = useState(''); const [rows, setRows] = useState([]); const [error, setError] = useState('');
  async function load(event) { event?.preventDefault(); try { const result = await apiRequest('/admin/reports/requests', { query: { from: from || undefined, to: to || undefined } }); setRows(result.data || []); setError(''); } catch (problem) { setError(errorText(problem)); } }
  useEffect(() => { load(); }, []);
  return <><PageTitle eyebrow="Operations analytics" title="Request reports" description="Request counts grouped by service type and status." /><Notice message={error} error /><form onSubmit={load} className="mb-5 flex flex-wrap items-end gap-3 rounded-2xl bg-white p-4"><label className="text-[10px] font-bold">From<input value={from} onChange={(event) => setFrom(event.target.value)} type="date" className="mt-1 block rounded-lg border border-navy/10 px-3 py-2 text-xs" /></label><label className="text-[10px] font-bold">To<input value={to} onChange={(event) => setTo(event.target.value)} type="date" className="mt-1 block rounded-lg border border-navy/10 px-3 py-2 text-xs" /></label><button className="rounded-full bg-navy px-5 py-2.5 text-xs font-bold text-white">Update report</button></form><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{rows.map((row) => <article key={`${row.type}-${row.status}`} className="rounded-2xl bg-white p-5 shadow-sm"><p className="text-[10px] font-bold uppercase tracking-wider text-gold">{row.type}</p><p className="display mt-2 text-2xl font-bold">{row.count}</p><p className="mt-1 text-xs text-navy/55">{row.status?.replaceAll('_', ' ')}</p></article>)}</div></>;
}

function AuditPage() {
  const [rows, setRows] = useState([]); const [resourceType, setResourceType] = useState(''); const [error, setError] = useState('');
  async function load(event) { event?.preventDefault(); try { const result = await apiRequest('/admin/audit-logs', { query: { limit: 100, resourceType: resourceType || undefined } }); setRows(result.data || []); setError(''); } catch (problem) { setError(errorText(problem)); } }
  useEffect(() => { load(); }, []);
  return <><PageTitle eyebrow="Security and activity" title="Audit log" description="Read recent changes made by staff across the workspace." /><Notice message={error} error /><form onSubmit={load} className="mb-4 flex gap-2 rounded-xl bg-white p-3"><input value={resourceType} onChange={(event) => setResourceType(event.target.value)} className="flex-1 rounded-lg border border-navy/10 px-3 py-2 text-xs" placeholder="Filter by resource type" /><button className="rounded-lg bg-navy px-4 text-xs font-bold text-white">Filter</button></form><div className="overflow-x-auto rounded-2xl bg-white shadow-sm"><table className="w-full min-w-[700px] text-left text-xs"><thead className="bg-paper text-[10px] uppercase text-navy/50"><tr>{['Action', 'Resource', 'Actor', 'When', 'Response'].map((value) => <th key={value} className="px-4 py-3">{value}</th>)}</tr></thead><tbody className="divide-y divide-navy/5">{rows.map((row) => <tr key={row.id}><td className="px-4 py-3 font-bold">{row.action}</td><td className="px-4 py-3">{row.resourceType}<span className="block text-[10px] text-navy/40">{row.resourceId}</span></td><td className="px-4 py-3">{row.actor ? `${row.actor.firstName} ${row.actor.lastName}` : 'System / visitor'}</td><td className="px-4 py-3 text-navy/55">{new Date(row.createdAt).toLocaleString()}</td><td className="px-4 py-3">{row.statusCode}</td></tr>)}</tbody></table></div></>;
}

function SettingsPage() {
  const [rows, setRows] = useState([]); const [error, setError] = useState(''); const [notice, setNotice] = useState(''); const [editor, setEditor] = useState({ key: '', value: '', isPublic: false, description: '' });
  async function load() { try { const result = await apiRequest('/admin/settings'); setRows(result.data || []); } catch (problem) { setError(errorText(problem)); } }
  useEffect(() => { load(); }, []);
  async function save(event) { event.preventDefault(); try { const result = await apiRequest('/admin/settings', { method: 'PUT', body: editor }); setNotice(`Saved setting ${result.data.key}.`); setEditor({ key: '', value: '', isPublic: false, description: '' }); await load(); } catch (problem) { setError(errorText(problem)); } }
  return <><PageTitle eyebrow="Workspace configuration" title="Settings" description="Update simple text settings used by the website. Public settings can be read by visitors." /><Notice message={error} error /><Notice message={notice} /><div className="grid gap-5 lg:grid-cols-[.8fr_1.2fr]"><form onSubmit={save} className="h-fit rounded-2xl bg-white p-5 shadow-sm"><h2 className="display font-bold">Add or update setting</h2><label className="mt-4 block text-xs font-bold">Key<input required pattern="[a-z][a-z0-9_.-]*" value={editor.key} onChange={(event) => setEditor({ ...editor, key: event.target.value })} className="mt-2 w-full rounded-lg border border-navy/10 px-3 py-2.5 font-mono text-xs" placeholder="site.contact_email" /></label><label className="mt-4 block text-xs font-bold">Value<input required value={editor.value} onChange={(event) => setEditor({ ...editor, value: event.target.value })} className="mt-2 w-full rounded-lg border border-navy/10 px-3 py-2.5 text-sm" placeholder="Enter a text value" /></label><label className="mt-4 block text-xs font-bold">Description<input value={editor.description} onChange={(event) => setEditor({ ...editor, description: event.target.value })} className="mt-2 w-full rounded-lg border border-navy/10 px-3 py-2.5 text-xs" /></label><label className="mt-4 flex items-center gap-2 text-xs"><input type="checkbox" checked={editor.isPublic} onChange={(event) => setEditor({ ...editor, isPublic: event.target.checked })} />Available through public settings API</label><button className="mt-5 w-full rounded-full bg-navy px-4 py-3 text-xs font-bold text-white">Save setting</button></form><div className="space-y-3">{rows.map((row) => <button key={row.key} onClick={() => setEditor({ key: row.key, value: ['string', 'number', 'boolean'].includes(typeof row.value) ? String(row.value) : '', isPublic: row.isPublic, description: row.description || '' })} className="block w-full rounded-2xl bg-white p-4 text-left shadow-sm hover:ring-1 hover:ring-gold"><span className="flex justify-between gap-3"><strong className="font-mono text-xs">{row.key}</strong><span className="text-[9px] font-bold uppercase text-gold">{row.isPublic ? 'Public' : 'Private'}</span></span><span className="mt-2 block truncate text-[10px] text-navy/45">{row.description || (['object'].includes(typeof row.value) ? 'Structured setting' : String(row.value))}</span></button>)}</div></div></>;
}

function MediaPage() {
  const [file, setFile] = useState(null);
  const [assets, setAssets] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  async function load() {
    try { const result = await apiRequest('/admin/media', { query: { limit: 100 } }); setAssets(result.data || []); }
    catch (problem) { setError(errorText(problem)); }
  }
  useEffect(() => { load(); }, []);
  async function upload(event) {
    event.preventDefault();
    if (!file) return;
    const formElement = event.currentTarget;
    setBusy(true); setError(''); setNotice('');
    try {
      const uploadedImage = await uploadImageToCloudinary(file);
      const result = await apiRequest('/admin/media', { method: 'POST', body: uploadedImage });
      setAssets((current) => [result.data, ...current]); setFile(null); formElement.reset(); setNotice('Image uploaded to Cloudinary and added to the library.');
    } catch (problem) { setError(errorText(problem)); }
    finally { setBusy(false); }
  }
  return <>
    <PageTitle eyebrow="Content tools" title="Media library" description="A reusable library of Cloudinary images. You can also upload and attach a photo directly while editing a hotel, banner, article, or other content." />
    <Notice message={error} error /><Notice message={notice} />
    <form onSubmit={upload} className="mb-6 max-w-2xl rounded-2xl bg-white p-5 shadow-sm">
      <label className="block text-xs font-bold">Choose an image<input required type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setFile(event.target.files?.[0] || null)} className="mt-3 block w-full rounded-xl border border-dashed border-navy/20 p-4 text-xs file:mr-4 file:rounded-full file:border-0 file:bg-gold file:px-4 file:py-2 file:text-xs file:font-bold" /></label>
      <button disabled={!file || busy} className="flash-cta mt-4 rounded-full px-6 py-3 text-xs font-bold text-navy disabled:opacity-50">{busy ? 'Uploading...' : 'Upload image'}</button>
    </form>
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{assets.map((asset) => <article key={asset.id} className="overflow-hidden rounded-2xl bg-white shadow-sm"><img src={asset.url} alt={asset.originalFilename} className="h-40 w-full object-cover" /><div className="p-3"><p className="truncate text-xs font-bold">{asset.originalFilename}</p><p className="mt-1 text-[10px] text-navy/45">{asset.width} ? {asset.height} ? {asset.format?.toUpperCase()}</p></div></article>)}</div>
    {!assets.length && <p className="rounded-xl bg-white p-6 text-center text-xs text-navy/50">Your uploaded images will appear here.</p>}
  </>;
}

export default function AdminPortal() {
  const location = useLocation(); const navigate = useNavigate(); const staff = getStoredStaff(); const token = sessionStorage.getItem('swiftlux.accessToken');
  async function logout() {
    await apiRequest('/auth/logout', { method: 'POST', auth: false }).catch(() => {});
    clearStaffSession();
    navigate('/admin/login');
  }
  const rawSection = location.pathname.split('/')[2] || 'dashboard';
  const section = rawSection === 'services' && location.pathname.split('/')[3] === 'categories' ? 'service-categories' : rawSection;
  const allowedItem = navItems.find((item) => item.id === section);
  if (!token || !staff) return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  if (allowedItem?.roles && !allowedItem.roles.includes(staff.role)) return <AdminFrame staff={staff} section={section} onLogout={logout}><div className="rounded-2xl bg-white p-8"><h1 className="display text-xl font-bold">Access restricted</h1><p className="mt-2 text-sm text-navy/55">Your staff role does not have access to this area.</p></div></AdminFrame>;
  let page;
  if (section === 'dashboard') page = <DashboardHome />;
  else if (section === 'enquiries' || section === 'requests') page = <WorkQueue kind={section} />;
  else if (section === 'customers') page = <CustomersPage />;
  else if (section === 'chat') page = <ChatConsole />;
  else if (section === 'notifications') page = <NotificationsPage />;
  else if (section === 'reports') page = <ReportsPage />;
  else if (section === 'audit') page = <AuditPage />;
  else if (section === 'settings') page = <SettingsPage />;
  else if (section === 'media') page = <MediaPage />;
  else if (collections[section]) page = <CollectionWorkbench config={collections[section]} />;
  else if (section === 'content') page = <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{contentSections.map((key) => <Link key={key} to={`/admin/${key}`} className="rounded-2xl bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"><p className="text-[10px] font-bold uppercase tracking-widest text-gold">Content manager</p><h2 className="display mt-2 font-bold">{collections[key].title}</h2><p className="mt-2 text-xs text-navy/50">Manage public {collections[key].title.toLowerCase()} through the CMS API.</p></Link>)}</div>;
  else page = <DashboardHome />;
  return <AdminFrame staff={staff} section={section} onLogout={logout}>{page}</AdminFrame>;
}
