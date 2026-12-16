import React, { useEffect, useState } from 'react';
import { apiRequest } from '../lib/api.js';
import { Header, ServiceRequestForm, EnquiryForm, Footer } from '../components/PublicSite.jsx';

const serviceDirectory = [
  { title: 'Visit visa guidance', group: 'VISA', icon: '✈', text: 'Understand the visit visa application steps and prepare for your trip.' },
  { title: 'Tourist visa guidance', group: 'VISA', icon: '◎', text: 'Get help navigating tourist visa requirements and documents.' },
  { title: 'Student pathway', group: 'VISA', icon: '⌑', text: 'Talk through study travel plans and student visa processing steps.' },
  { title: 'Work visa guidance', group: 'VISA', icon: '▤', text: 'Discuss work travel pathways and how to prepare your application.' },
  { title: 'Flight requests', group: 'TRAVEL', icon: '✈', text: 'Share your route and preferred dates for an advisor to review flight options.' },
  { title: 'Hotel requests', group: 'TRAVEL', icon: '⌂', text: 'Tell us where you are staying and what you need from your accommodation.' },
  { title: 'Airport lounge requests', group: 'TRAVEL', icon: '◇', text: 'Ask our team about lounge access options for your travel plans.' },
  { title: 'Travel consultation', group: 'ADVISORY', icon: '☏', text: 'Speak with an advisor about routes, travel plans, and your next steps.' },
];

function ServicesDashboard() {
  const [activeGroup, setActiveGroup] = useState('ALL');
  const [apiServices, setApiServices] = useState([]);
  const [serviceCategories, setServiceCategories] = useState([]);
  useEffect(() => { apiRequest('/services/categories', { auth: false }).then((result) => setServiceCategories(result.data || [])).catch(() => setServiceCategories([])); }, []);
  useEffect(() => { apiRequest('/services', { query: { limit: 100, category: activeGroup === 'ALL' ? undefined : activeGroup }, auth: false }).then((result) => setApiServices(result.data || [])).catch(() => setApiServices([])); }, [activeGroup]);
  useEffect(() => {
    const targets = document.querySelectorAll('[data-reveal]');
    if (!('IntersectionObserver' in window)) {
      targets.forEach((target) => target.classList.add('is-visible'));
      return undefined;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    targets.forEach((target) => observer.observe(target));
    return () => observer.disconnect();
  }, [activeGroup]);
  const filters = serviceCategories.length ? [['ALL', 'All services'], ...serviceCategories.map((category) => [category.slug, category.name])] : [['ALL', 'All services'], ['VISA', 'Visa support'], ['TRAVEL', 'Travel requests'], ['ADVISORY', 'Consultation']];
  const fallbackServices = activeGroup === 'ALL' ? serviceDirectory : serviceDirectory.filter((service) => service.group === activeGroup);
  const visibleServices = apiServices.length ? apiServices.map((service) => ({ ...service, title: service.name, text: service.shortDescription || service.description, group: service.category?.name || 'Service', icon: '✦' })) : fallbackServices;
  return <div className="min-h-screen bg-paper text-navy antialiased"><Header /><main>
    <section className="bg-navy px-5 py-14 text-white sm:py-20 lg:px-10"><div className="mx-auto max-w-7xl"><p className="text-[10px] font-bold uppercase tracking-[.24em] text-gold">SwiftLux service desk</p><div className="mt-4 flex flex-col justify-between gap-6 lg:flex-row lg:items-end"><div><h1 className="display max-w-3xl text-4xl font-semibold leading-tight tracking-[-.04em] sm:text-6xl">What can we help you plan?</h1><p className="mt-4 max-w-2xl text-sm leading-6 text-white/70 sm:text-base">Explore all our travel and visa support in one place. Choose a service to learn more and send an enquiry when you are ready.</p></div><a href="/#contact" className="inline-flex w-fit rounded-full bg-gold px-6 py-4 text-sm font-bold text-navy transition hover:bg-gold-light">Start an enquiry <span className="ml-2">&#8599;</span></a></div><div className="mt-8 flex flex-wrap gap-3 text-xs text-white/75"><span className="rounded-full border border-white/20 px-4 py-2">No sign-up required</span><span className="rounded-full border border-white/20 px-4 py-2">Personal advisor follow-up</span><span className="rounded-full border border-white/20 px-4 py-2">Your plans, your pace</span></div></div></section>
    <section className="mx-auto max-w-7xl px-5 py-12 lg:px-10 lg:py-16"><div className="grid gap-8 lg:grid-cols-[1fr_270px]"><div><div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center"><div><p className="text-[10px] font-bold uppercase tracking-[.2em] text-gold">Browse the service directory</p><h2 className="display mt-2 text-2xl font-bold">Find the support you need</h2></div><p className="text-xs text-navy/55">{visibleServices.length} services</p></div><div className="mt-6 flex flex-wrap gap-2" aria-label="Filter services">{filters.map(([value, label]) => <button type="button" key={value} onClick={() => setActiveGroup(value)} aria-pressed={activeGroup === value} className={`rounded-full px-4 py-2.5 text-xs font-bold transition ${activeGroup === value ? 'bg-navy text-white' : 'border border-navy/15 bg-white text-navy/65 hover:border-gold hover:text-navy'}`}>{label}</button>)}</div><div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{visibleServices.map((service, index) => <article key={service.title} className="flex min-h-56 flex-col rounded-2xl border border-navy/10 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg" data-reveal><div className="flex items-start justify-between"><span className="grid size-12 place-items-center rounded-xl bg-gold/15 text-xl text-navy">{service.icon}</span><span className="rounded-full bg-paper px-3 py-1.5 text-[9px] font-bold uppercase tracking-wider text-navy/60">{service.group === 'VISA' ? 'Visa support' : service.group === 'TRAVEL' ? 'Travel request' : 'Consultation'}</span></div><h3 className="display mt-5 text-lg font-bold">{service.title}</h3><p className="mt-2 flex-1 text-xs leading-5 text-navy/60">{service.text}</p><a href={service.slug ? `/services/${encodeURIComponent(service.slug)}` : "/#contact"} className="mt-5 inline-flex items-center text-xs font-bold text-navy hover:text-gold">{service.slug ? "View service details" : "Ask about this service"} <span className="ml-2 text-gold">&#8599;</span></a></article>)}</div></div><aside className="h-fit rounded-2xl bg-[#eee9df] p-6"><p className="text-[10px] font-bold uppercase tracking-[.18em] text-gold">Your next steps</p><h3 className="display mt-3 text-xl font-bold">Simple to get started</h3><ol className="mt-5 space-y-4">{[['1', 'Choose a service'], ['2', 'Send us your plans'], ['3', 'Talk with an advisor']].map(([number, text]) => <li className="flex gap-3 text-xs font-medium" key={number}><span className="grid size-6 shrink-0 place-items-center rounded-full bg-navy text-[10px] text-white">{number}</span><span className="pt-1">{text}</span></li>)}</ol><p className="mt-5 border-t border-navy/10 pt-4 text-[10px] leading-5 text-navy/55">Requests are reviewed by our team. Availability and booking details are confirmed separately.</p><a className="mt-4 inline-flex text-xs font-bold text-navy hover:text-gold" href="/#how-it-works">See how it works →</a></aside></div><div className="mt-12 rounded-2xl bg-white p-6 text-center sm:p-8"><h3 className="display text-xl font-bold">Not sure which service fits?</h3><p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-navy/60">Tell us what you hope to do and we will help you work out where to start.</p><a href="/#contact" className="mt-5 inline-flex rounded-full bg-gold px-6 py-3.5 text-sm font-bold text-navy hover:bg-gold-light">Talk to SwiftLux <span className="ml-2">↗</span></a></div></section>
    <ServiceRequestForm />
    <EnquiryForm />
  </main><Footer /></div>;
}


export default ServicesDashboard;
