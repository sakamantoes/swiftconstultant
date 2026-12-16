import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../lib/api.js';

const specialtyOptions = ['VISA', 'FLIGHT', 'HOTEL', 'LOUNGE', 'CONSULTATION', 'ENQUIRY', 'CONTENT'];

export default function StaffRegisterPage() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const result = await apiRequest('/staff/register', {
        method: 'POST', auth: false,
        body: {
          firstName: values.get('firstName'), lastName: values.get('lastName'),
          email: values.get('email'), phone: values.get('phone') || undefined,
          password: values.get('password'), role: values.get('role'),
          specialties: values.getAll('specialties'),
        },
      });
      setMessage(result.message || 'Application sent for admin approval.');
      form.reset();
    } catch (problem) {
      setError(problem.message || 'We could not submit your staff application.');
    } finally { setBusy(false); }
  }

  return <main className="grid min-h-screen place-items-center bg-navy px-5 py-12"><section className="w-full max-w-xl rounded-3xl bg-white p-7 shadow-2xl sm:p-10">
    <Link to="/admin/login" className="display text-sm font-extrabold tracking-[.16em] text-navy">SWIFTLUX <span className="text-gold">STAFF</span></Link>
    <p className="mt-8 text-[10px] font-bold uppercase tracking-[.2em] text-gold">Join the SwiftLux team</p>
    <h1 className="display mt-2 text-3xl font-bold text-navy">Request a staff account</h1>
    <p className="mt-2 text-sm leading-6 text-navy/55">An administrator will review your details and activate your account. You can sign in after approval.</p>
    {message && <p role="status" className="mt-5 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{message}</p>}
    {error && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
    <form onSubmit={submit} className="mt-6 grid gap-4 sm:grid-cols-2">
      <label className="text-xs font-bold">First name<input required name="firstName" autoComplete="given-name" className="mt-2 w-full rounded-lg border border-navy/15 px-3 py-3 text-sm font-normal" /></label>
      <label className="text-xs font-bold">Last name<input required name="lastName" autoComplete="family-name" className="mt-2 w-full rounded-lg border border-navy/15 px-3 py-3 text-sm font-normal" /></label>
      <label className="text-xs font-bold sm:col-span-2">Work email<input required type="email" name="email" autoComplete="email" className="mt-2 w-full rounded-lg border border-navy/15 px-3 py-3 text-sm font-normal" /></label>
      <label className="text-xs font-bold">Phone<input name="phone" autoComplete="tel" className="mt-2 w-full rounded-lg border border-navy/15 px-3 py-3 text-sm font-normal" /></label>
      <label className="text-xs font-bold">Requested role<select name="role" className="mt-2 w-full rounded-lg border border-navy/15 bg-white px-3 py-3 text-sm font-normal"><option value="CUSTOMER_SUPPORT">Customer support</option><option value="CONSULTANT">Consultant</option><option value="RESERVATION_OFFICER">Reservation officer</option><option value="CONTENT_MANAGER">Content manager</option><option value="FINANCE_OFFICER">Finance officer</option></select></label>
      <fieldset className="sm:col-span-2"><legend className="text-xs font-bold">Service specialties</legend><div className="mt-2 flex flex-wrap gap-2">{specialtyOptions.map((specialty) => <label key={specialty} className="flex items-center gap-2 rounded-full bg-paper px-3 py-2 text-[10px] font-semibold"><input type="checkbox" name="specialties" value={specialty} />{specialty.replaceAll('_', ' ')}</label>)}</div></fieldset>
      <label className="text-xs font-bold sm:col-span-2">Create password<input required minLength={6} type="password" name="password" autoComplete="new-password" className="mt-2 w-full rounded-lg border border-navy/15 px-3 py-3 text-sm font-normal" /></label>
      <button disabled={busy} className="flash-cta rounded-full px-5 py-3.5 text-sm font-bold text-navy disabled:opacity-60 sm:col-span-2">{busy ? 'Submitting...' : 'Send for admin approval'}</button>
    </form>
    <p className="mt-5 text-center text-xs text-navy/55">Already approved? <Link to="/admin/login" className="font-bold text-gold">Sign in</Link></p>
  </section></main>;
}
