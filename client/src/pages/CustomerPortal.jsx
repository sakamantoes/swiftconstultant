import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import PasswordField from '../components/PasswordField.jsx';
import {
  apiRequest,
  clearCustomerSession,
  getStoredCustomer,
  saveCustomerSession,
} from '../lib/api.js';

const statuses = {
  NEW: 'Received',
  PENDING: 'Pending review',
  ASSIGNED: 'Assigned to an advisor',
  IN_PROGRESS: 'In progress',
  AWAITING_CUSTOMER: 'Waiting for your information',
  AWAITING_PROVIDER: 'Checking with a provider',
  CONFIRMED: 'Confirmed by SwiftLux',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
  REJECTED: 'Unable to proceed',
  RESOLVED: 'Resolved',
  CLOSED: 'Closed',
};

const requestDetailLabels = {
  hotelName: 'Hotel', loungeName: 'Lounge', location: 'City or location', airport: 'Airport or city',
  checkIn: 'Check-in', checkOut: 'Check-out', guestCount: 'Guests', roomCount: 'Rooms',
  roomPreference: 'Room preference', specialRequests: 'Special requests', reservationDate: 'Visit date',
  preferredTime: 'Preferred time', reservationType: 'Visit type', tripType: 'Trip type',
  departureDate: 'Departure date', returnDate: 'Return date', origin: 'From', destination: 'To',
  topic: 'Consultation topic', listing: 'Selected listing',
};

function requestDetails(value) {
  let parsed = value;
  for (let pass = 0; pass < 2 && typeof parsed === 'string'; pass += 1) {
    try {
      const decoded = JSON.parse(parsed);
      if (decoded === parsed) break;
      parsed = decoded;
    } catch {
      break;
    }
  }
  if (Array.isArray(parsed)) parsed = Object.fromEntries(parsed.map((item, index) => [`item${index + 1}`, item]));
  if (typeof parsed === 'string') parsed = { requestDetails: parsed };
  if (!parsed || typeof parsed !== 'object') return [];

  const keys = Object.keys(parsed);
  if (keys.length && keys.every((key) => /^\d+$/.test(key))) {
    try {
      const decoded = JSON.parse(keys.sort((a, b) => Number(a) - Number(b)).map((key) => parsed[key]).join(''));
      if (decoded && typeof decoded === 'object') parsed = Array.isArray(decoded)
        ? Object.fromEntries(decoded.map((item, index) => [`item${index + 1}`, item]))
        : decoded;
    } catch {
      // Keep real numeric-key fields as supplied.
    }
  }

  const humanize = (key) => requestDetailLabels[key]
    || key.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replaceAll('_', ' ').replace(/^./, (letter) => letter.toUpperCase());
  const format = (item, key = '') => {
    if (item === null || item === undefined || item === '') return 'Not provided';
    if (typeof item === 'boolean') return item ? 'Yes' : 'No';
    if (Array.isArray(item)) return item.map((entry) => format(entry)).join(', ');
    if (typeof item === 'object') return Object.entries(item).map(([childKey, childValue]) => `${humanize(childKey)}: ${format(childValue, childKey)}`).join(' | ');
    if (typeof item === 'string' && /^(checkIn|checkOut|reservationDate|departureDate|returnDate)$/i.test(key) && /^\d{4}-\d{2}-\d{2}/.test(item)) return item.slice(0, 10);
    return String(item);
  };

  return Object.entries(parsed).filter(([, item]) => item !== null && item !== undefined && item !== '')
    .map(([key, item]) => ({ key, label: humanize(key), value: format(item, key) }));
}

function messageOf(error) {
  if (error?.details?.length) {
    const fieldErrors = error.details.map(({ field, message }) => `${field ? `${field}: ` : ''}${message}`);
    return `${error.message} ${fieldErrors.join(' ')}`;
  }
  return error?.message || 'Something went wrong. Please try again.';
}

function Alert({ children, error = false }) {
  if (!children) return null;
  return <p role={error ? 'alert' : 'status'} className={`rounded-xl px-4 py-3 text-sm ${error ? 'bg-red-50 text-red-800' : 'bg-emerald-50 text-emerald-800'}`}>{children}</p>;
}

function AccountForm({ mode, onModeChange, onSession, onMessage }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';

  useEffect(() => {
    if (mode === 'verify' && token) {
      setBusy(true);
      apiRequest('/customer-auth/verify-email', { method: 'POST', auth: false, body: { token } })
        .then((result) => {
          onMessage(result.message);
          onModeChange('login');
          navigate('/account', { replace: true });
        })
        .catch((problem) => setError(messageOf(problem)))
        .finally(() => setBusy(false));
    }
  }, [mode, token]);

  async function submit(event) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    setBusy(true);
    setError('');
    try {
      let result;
      if (mode === 'register') {
        result = await apiRequest('/customer-auth/register', {
          method: 'POST',
          auth: false,
          body: {
            firstName: values.get('firstName'),
            lastName: values.get('lastName'),
            email: values.get('email'),
            phone: String(values.get('phone') || '').trim() || undefined,
            password: values.get('password'),
          },
        });
        saveCustomerSession(result);
        onSession(result.customer);
        onMessage(result.message);
      } else if (mode === 'forgot') {
        result = await apiRequest('/customer-auth/forgot-password', {
          method: 'POST',
          auth: false,
          body: { email: values.get('email') },
        });
        onMessage(result.message);
        onModeChange('login');
      } else if (mode === 'reset') {
        result = await apiRequest('/customer-auth/reset-password', {
          method: 'POST',
          auth: false,
          body: { token, password: values.get('password') },
        });
        onMessage(result.message);
        onModeChange('login');
        navigate('/account', { replace: true });
      } else {
        result = await apiRequest('/customer-auth/login', {
          method: 'POST',
          auth: false,
          body: { email: values.get('email'), password: values.get('password') },
        });
        saveCustomerSession(result);
        onSession(result.customer);
      }
    } catch (problem) {
      setError(messageOf(problem));
    } finally {
      setBusy(false);
    }
  }

  const titles = {
    login: 'Welcome back',
    register: 'Create your account',
    forgot: 'Reset your password',
    reset: 'Choose a new password',
    verify: 'Email link',
  };
  const descriptions = {
    login: 'Sign in to see your enquiries and travel requests.',
    register: 'Create a secure account to track requests and advisor updates.',
    forgot: 'Enter the email address on your account. We will send reset instructions if it exists.',
    reset: 'Use a new password with at least 10 characters.',
    verify: busy ? 'Checking your link...' : 'This account link is being checked.',
  };

  return <section className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-xl sm:p-9">
    <Link to="/" className="display text-sm font-extrabold tracking-[.16em] text-navy">SWIFTLUX <span className="text-gold">CONSULT LTD</span></Link>
    <p className="mt-8 text-[10px] font-bold uppercase tracking-[.2em] text-gold">Customer account</p>
    <h1 className="display mt-2 text-3xl font-bold text-navy">{titles[mode]}</h1>
    <p className="mt-2 text-sm leading-6 text-navy/55">{descriptions[mode]}</p>
    <div className="mt-5"><Alert error={!!error}>{error}</Alert></div>
    {mode !== 'verify' && <form onSubmit={submit} className="mt-6 space-y-4">
      {mode === 'register' && <>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-xs font-bold text-navy">First name<input required name="firstName" autoComplete="given-name" maxLength="80" className="mt-2 w-full rounded-xl border border-navy/15 px-4 py-3 text-sm font-normal" /></label>
          <label className="text-xs font-bold text-navy">Last name<input required name="lastName" autoComplete="family-name" maxLength="80" className="mt-2 w-full rounded-xl border border-navy/15 px-4 py-3 text-sm font-normal" /></label>
        </div>
        <label className="block text-xs font-bold text-navy">Phone (optional)<input name="phone" type="tel" autoComplete="tel" maxLength="32" className="mt-2 w-full rounded-xl border border-navy/15 px-4 py-3 text-sm font-normal" /></label>
      </>}
      {mode !== 'reset' && <label className="block text-xs font-bold text-navy">Email address<input required type="email" name="email" autoComplete="email" className="mt-2 w-full rounded-xl border border-navy/15 px-4 py-3 text-sm font-normal" /></label>}
      {(mode === 'login' || mode === 'register') && <PasswordField label="Password" required name="password" minLength={mode === 'register' ? 10 : 1} maxLength="72" autoComplete={mode === 'register' ? 'new-password' : 'current-password'} />}
      {mode === 'reset' && <PasswordField label="New password" required name="password" minLength="10" maxLength="72" autoComplete="new-password" />}
      <button disabled={busy} className="flash-cta w-full rounded-full px-5 py-3.5 text-sm font-bold text-navy disabled:opacity-60">{busy ? 'Please wait...' : mode === 'register' ? 'Create account' : mode === 'forgot' ? 'Send reset instructions' : mode === 'reset' ? 'Update password' : 'Sign in'}</button>
    </form>}
    <div className="mt-5 flex flex-wrap justify-between gap-3 text-xs">
      {mode === 'verify' ? <button type="button" onClick={() => onModeChange('login')} className="font-bold text-navy hover:text-gold">Back to sign in</button> : mode === 'login' ? <>
        <button type="button" onClick={() => onModeChange('forgot')} className="font-semibold text-navy/60 hover:text-gold">Forgot password?</button>
        <button type="button" onClick={() => onModeChange('register')} className="font-bold text-navy hover:text-gold">Create an account</button>
      </> : mode !== 'verify' && <button type="button" onClick={() => onModeChange('login')} className="font-bold text-navy hover:text-gold">Back to sign in</button>}
    </div>
    <p className="mt-7 border-t border-navy/10 pt-5 text-xs leading-5 text-navy/45">Flights, hotels, and lounge services are handled as requests. A request is not a confirmed booking; your advisor will update its status.</p>
  </section>;
}

function CustomerChatHistory({ chats, onRefresh, onNotice, onError }) {
  const [selectedId, setSelectedId] = useState('');
  const [busy, setBusy] = useState(false);
  const selectedChat = chats.find((chat) => chat.id === selectedId) || chats[0] || null;

  useEffect(() => {
    if (!selectedId && chats.length) setSelectedId(chats[0].id);
    else if (selectedId && !chats.some((chat) => chat.id === selectedId)) setSelectedId(chats[0]?.id || '');
  }, [chats, selectedId]);

  async function continueChat() {
    if (!selectedChat) return;
    setBusy(true);
    onError('');
    try {
      if (selectedChat.status === 'CLOSED') {
        await apiRequest(`/customer-portal/chats/${selectedChat.id}/reopen`, { method: 'POST', auth: 'customer' });
        onNotice('This conversation is open again. An advisor will see your follow-up.');
        await onRefresh();
      }
      window.dispatchEvent(new CustomEvent('swiftlux:resume-chat', { detail: selectedChat.id }));
    } catch (problem) {
      onError(messageOf(problem));
    } finally {
      setBusy(false);
    }
  }

  return <section className="mt-5 rounded-2xl bg-white p-5 shadow-sm sm:p-7">
    <p className="text-[10px] font-bold uppercase tracking-[.2em] text-gold">Advisor conversations</p>
    <h2 className="display mt-2 text-xl font-bold">Your chat history</h2>
    {!chats.length ? <p className="mt-3 text-xs leading-5 text-navy/55">Chats you start while signed in will be saved here. Open any conversation later to read it or continue with the team.</p> :
      <div className="mt-4 grid gap-4 lg:grid-cols-[.8fr_1.2fr]">
        <div className="space-y-2" aria-label="Previous chats">{chats.map((chat) => {
          const latest = chat.messages?.at(-1);
          return <button key={chat.id} type="button" onClick={() => setSelectedId(chat.id)} aria-pressed={selectedChat?.id === chat.id} className={`w-full rounded-xl border p-3 text-left ${selectedChat?.id === chat.id ? 'border-gold bg-[#fffaf0]' : 'border-navy/10 bg-white hover:border-gold'}`}>
            <span className="flex items-center justify-between gap-2"><strong className="text-xs">{chat.enquiry?.reference ? `Enquiry ${chat.enquiry.reference}` : `Conversation from ${new Date(chat.createdAt).toLocaleDateString()}`}</strong><span className="text-[9px] font-bold text-navy/50">{chat.status === 'CLOSED' ? 'Complete' : 'Open'}</span></span>
            <span className="mt-1 block text-[10px] text-navy/50">{chat.assignee ? `With ${chat.assignee.firstName} ${chat.assignee.lastName}` : 'SwiftLux support team'}</span>
            {latest && <span className="mt-2 block truncate text-[10px] text-navy/65">{latest.senderType === 'STAFF' ? 'SwiftLux: ' : 'You: '}{latest.message}</span>}
          </button>;
        })}</div>
        {selectedChat && <div className="min-w-0 rounded-xl border border-navy/10 p-3 sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy/10 pb-3"><div><p className="text-xs font-bold">{selectedChat.enquiry?.reference ? `Enquiry ${selectedChat.enquiry.reference}` : 'SwiftLux support conversation'}</p><p className="mt-1 text-[10px] text-navy/50">{selectedChat.assignee ? `Handled by ${selectedChat.assignee.firstName} ${selectedChat.assignee.lastName}` : 'Handled by the support team'} · {selectedChat.status === 'CLOSED' ? 'Completed' : 'In progress'}</p></div><button type="button" disabled={busy} onClick={continueChat} className="rounded-full bg-navy px-4 py-2.5 text-[10px] font-bold text-white disabled:opacity-50">{busy ? 'Opening...' : selectedChat.status === 'CLOSED' ? 'Reopen and follow up' : 'Continue chat'}</button></div>
          <div className="mt-3 max-h-80 space-y-2 overflow-y-auto" aria-label="Conversation messages">{(selectedChat.messages || []).map((message) => <div key={message.id} className={`max-w-[90%] rounded-xl p-3 text-xs leading-5 ${message.senderType === 'VISITOR' ? 'ml-auto bg-navy text-white' : 'bg-paper text-navy/80'}`}><p className="mb-1 text-[9px] font-bold opacity-60">{message.senderType === 'STAFF' ? 'SwiftLux team' : 'You'} · {new Date(message.createdAt).toLocaleString()}</p><p className="whitespace-pre-wrap">{message.message}</p></div>)}{!selectedChat.messages?.length && <p className="py-5 text-center text-xs text-navy/45">No messages in this conversation yet.</p>}</div>
        </div>}
      </div>}
  </section>;
}

function CustomerDashboard({ customer, onLogout }) {
  const [dashboard, setDashboard] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  async function load() {
    setBusy(true);
    try {
      const result = await apiRequest('/customer-portal/dashboard', { auth: 'customer' });
      setDashboard(result.data);
      setError('');
    } catch (problem) {
      if (problem.status === 401) onLogout();
      else setError(messageOf(problem));
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => { load(); }, []);
  async function saveProfile(event) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    try {
      const result = await apiRequest('/customer-portal/profile', {
        method: 'PATCH',
        auth: 'customer',
        body: {
          firstName: values.get('firstName'),
          lastName: values.get('lastName'),
          phone: String(values.get('phone') || '').trim() || null,
        },
      });
      setDashboard((current) => ({ ...current, customer: result.data }));
      sessionStorage.setItem('swiftlux.customer', JSON.stringify(result.data));
      setNotice('Your profile was updated.');
      setProfileOpen(false);
    } catch (problem) {
      setError(messageOf(problem));
    }
  }

  const records = [
    ...(dashboard?.requests || []).map((item) => ({ ...item, kind: item.type })),
    ...(dashboard?.enquiries || []).map((item) => ({ ...item, kind: item.category })),
  ].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  return <div className="w-full max-w-5xl">
    <header className="mb-7 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-navy p-5 text-white sm:p-7">
      <div><p className="text-[10px] font-bold uppercase tracking-[.2em] text-gold">Your SwiftLux account</p><h1 className="display mt-2 text-2xl font-bold">Hello, {dashboard?.customer?.firstName || customer.firstName}</h1><p className="mt-1 text-xs text-white/60">{dashboard?.customer?.email || customer.email}</p></div>
      <div className="flex gap-2"><button onClick={() => setProfileOpen((value) => !value)} className="rounded-full border border-white/25 px-4 py-2.5 text-xs font-bold hover:border-gold">Edit profile</button><button onClick={onLogout} className="rounded-full bg-gold px-4 py-2.5 text-xs font-bold text-navy">Sign out</button></div>
    </header>
    <Alert>{notice}</Alert><div className="mt-3"><Alert error={!!error}>{error}</Alert></div>
    {profileOpen && <form onSubmit={saveProfile} className="mb-5 grid gap-4 rounded-2xl bg-white p-5 shadow-sm sm:grid-cols-3">
      <label className="text-xs font-bold">First name<input name="firstName" required defaultValue={dashboard?.customer?.firstName || customer.firstName} className="mt-2 w-full rounded-lg border border-navy/15 px-3 py-2.5 text-sm font-normal" /></label>
      <label className="text-xs font-bold">Last name<input name="lastName" required defaultValue={dashboard?.customer?.lastName || customer.lastName} className="mt-2 w-full rounded-lg border border-navy/15 px-3 py-2.5 text-sm font-normal" /></label>
      <label className="text-xs font-bold">Phone<input name="phone" defaultValue={dashboard?.customer?.phone || customer.phone || ''} className="mt-2 w-full rounded-lg border border-navy/15 px-3 py-2.5 text-sm font-normal" /></label>
      <button className="rounded-full bg-navy px-4 py-3 text-xs font-bold text-white sm:col-span-3">Save profile</button>
    </form>}
    <section className="rounded-2xl bg-white p-5 shadow-sm sm:p-7">
      <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[.2em] text-gold">Requests and enquiries</p><h2 className="display mt-2 text-xl font-bold">Your travel activity</h2></div><button onClick={load} disabled={busy} className="text-xs font-bold text-navy hover:text-gold">Refresh ↻</button></div>
      {busy && <p className="mt-6 text-sm text-navy/50">Loading your requests...</p>}
      {!busy && records.length === 0 && <div className="mt-6 rounded-xl bg-paper p-6 text-center"><p className="text-sm font-semibold">Nothing here yet</p><p className="mt-2 text-xs text-navy/55">When you send an enquiry or travel request, it will appear here.</p><Link to="/#contact" className="mt-4 inline-flex rounded-full bg-gold px-5 py-3 text-xs font-bold text-navy">Start an enquiry</Link></div>}
      <div className="mt-5 space-y-3">{records.map((record) => <article key={record.id} className="rounded-xl border border-navy/10 p-4">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-wider text-gold">{record.kind} · {record.reference}</p><h3 className="mt-1 text-sm font-bold">{record.subject || `${record.kind} request`}</h3><p className="mt-1 text-[10px] text-navy/45">Submitted {new Date(record.createdAt).toLocaleDateString()}</p></div><span className="rounded-full bg-paper px-3 py-1.5 text-[10px] font-bold">{statuses[record.status] || record.status}</span></div>
        {record.type && <div className="mt-3 rounded-lg bg-paper p-3 text-xs leading-5 text-navy/65"><dl className="grid gap-2 sm:grid-cols-2">{requestDetails(record.details).map((detail) => <div key={detail.key} className="rounded-lg bg-white p-3"><dt className="text-[9px] font-bold uppercase tracking-wide text-navy/45">{detail.label}</dt><dd className="mt-1 break-words text-xs leading-5 text-navy/80">{detail.value}</dd></div>)}</dl></div>}
        {record.type && <p className="mt-2 text-xs font-semibold">Payment: {record.isPaid ? 'Marked paid / receipt checked' : 'Awaiting payment confirmation'}</p>}
        {record.externalReference && <p className="mt-2 text-xs text-navy/60">Provider reference: {record.externalReference}</p>}
        {record.status === 'CONFIRMED' && record.confirmedAt && <p className="mt-2 text-xs font-semibold text-emerald-800">Confirmed {new Date(record.confirmedAt).toLocaleString()}</p>}
      </article>)}</div>
    </section>
    <CustomerChatHistory chats={dashboard?.chats || []} onRefresh={load} onNotice={setNotice} onError={setError} />
  </div>;
}

export default function CustomerPortal() {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [mode, setMode] = useState(location.pathname.endsWith('/reset') ? 'reset' : searchParams.get('token') ? 'verify' : 'login');
  const [customer, setCustomer] = useState(getStoredCustomer);
  const [notice, setNotice] = useState('');
  async function logout() {
    await apiRequest('/customer-auth/logout', { method: 'POST', auth: false }).catch(() => {});
    clearCustomerSession();
    setCustomer(null);
    setNotice('You have signed out.');
  }
  function handleSession(session) {
    setCustomer(session);
    window.dispatchEvent(new Event('swiftlux:customer-session'));
  }

  return <main className="grid min-h-screen place-items-center bg-paper px-4 py-10 sm:px-6">
    <div className="w-full">
      <div className="mx-auto mb-4 max-w-5xl"><Link to="/" className="text-xs font-semibold text-navy/60 hover:text-gold">← Back to SwiftLux</Link></div>
      {customer
        ? <div className="mx-auto max-w-5xl"><Alert>{notice}</Alert><CustomerDashboard customer={customer} onLogout={logout} /></div>
        : <div className="mx-auto max-w-lg"><Alert>{notice}</Alert><div className="mt-3"><AccountForm mode={mode} onModeChange={setMode} onSession={handleSession} onMessage={setNotice} /></div></div>}
    </div>
  </main>;
}
