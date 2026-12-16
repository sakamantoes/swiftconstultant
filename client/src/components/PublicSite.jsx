import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest, getStoredCustomer } from '../lib/api.js';

const services = [
  {
    number: '01',
    title: 'Visa guidance',
    description: 'Understand the application steps for visit, tourist, student, and work visas.',
    image: 'photo-1516321318423-f06f85e504b3',
    alt: 'Advisor helping a client review travel documents',
    category: 'VISA',
  },
  {
    number: '02',
    title: 'Flight assistance',
    description: 'Talk through your route and get help with flight options and reservation requests.',
    image: 'photo-1436491865332-7a61a109cc05',
    alt: 'Airplane wing above the clouds',
    category: 'FLIGHT',
  },
  {
    number: '03',
    title: 'Hotel stays',
    description: 'Tell us where you are going and what you need from your accommodation.',
    image: 'photo-1566073771259-6a8506099945',
    alt: 'Welcoming hotel beside a pool',
    category: 'HOTEL',
  },
  {
    number: '04',
    title: 'Travel consultation',
    description: 'Get personal route advice and a clearer plan for your next journey.',
    image: 'photo-1488646953014-85cb44e25828',
    alt: 'Traveler planning a journey with a map',
    category: 'GENERAL',
  },
];

const steps = [
  ['01', 'Tell us what you need', 'Share your plans in a short enquiry. No customer account is needed.'],
  ['02', 'Speak with our team', 'An advisor will learn about your goals and discuss suitable next steps.'],
  ['03', 'Move forward with clarity', 'Get personal guidance for your visa or travel request.'],
];

const heroScenes = [
  { title: 'Thoughtful consultation', image: 'photo-1556761175-b413da4baf72', alt: 'Travel consultant talking through a plan with clients' },
  { title: 'Dining along the way', image: 'photo-1414235077428-338989a2e8c0', alt: 'Beautifully set table at a destination restaurant' },
  { title: 'A new place to discover', image: 'photo-1500530855697-b586d89ba3ee', alt: 'Beautiful mountain and lake travel view' },
  { title: 'On the trail', image: 'photo-1551632811-561732d1e306', alt: 'Hikers exploring a mountain trail' },
  { title: 'See the world differently', image: 'photo-1476514525535-07fb3b4ae5f1', alt: 'A scenic lake surrounded by mountains' },
  { title: 'The journey is part of it', image: 'photo-1436491865332-7a61a109cc05', alt: 'Airplane wing in the sky above the clouds' },
];

function Photo({ id, alt, className = '' }) {
  return <img className={className} src={`https://images.unsplash.com/${id}?auto=format&fit=crop&w=1000&q=85`} alt={alt} loading="lazy" />;
}

function Brand({ dark = false }) {
  return (
    <a className={`flex items-center gap-3 ${dark ? 'text-navy' : 'text-white'}`} href="/#home" aria-label="SwiftLux Consult home">
      <span className="grid size-11 place-items-center rounded-full bg-gold text-lg font-bold text-navy">S</span>
      <span className="leading-tight"><span className="display block text-sm font-extrabold tracking-[.15em]">SWIFTLUX</span><span className={`mt-1 block text-[9px] tracking-[.24em] ${dark ? 'text-navy/55' : 'text-white/65'}`}>CONSULT LTD</span></span>
    </a>
  );
}

function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);
  return (
    <>
      <div className="hidden bg-navy py-2 text-center text-[10px] font-medium tracking-wide text-white/80 sm:block">Personal travel and visa guidance, built around your goals <span className="mx-2 text-gold">•</span> No sign-up required</div>
      <header className="sticky top-0 z-30 border-b border-navy/10 bg-white/95 backdrop-blur">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 lg:px-10" aria-label="Main navigation">
          <Brand dark />
          <div className="hidden items-center gap-8 text-sm font-medium text-navy/75 md:flex">
            <a className="transition hover:text-gold" href="/#destinations">Destinations</a>
            <a className="transition hover:text-gold" href="/services">All services</a><a className="transition hover:text-gold" href="/hotels">Hotels</a><a className="transition hover:text-gold" href="/opportunities">Scholarships</a>
            <a className="transition hover:text-gold" href="/#how-it-works">How it works</a>
            <a className="transition hover:text-gold" href="/#about">About SwiftLux</a>
          </div>
          <div className="hidden items-center gap-3 sm:flex"><a href="/account" className="rounded-full border border-navy/15 px-4 py-3 text-xs font-bold text-navy transition hover:border-gold hover:text-gold">My trips</a><a href="/#contact" className="rounded-full bg-navy px-5 py-3 text-xs font-bold text-white transition hover:bg-navy-light">Talk to an advisor <span className="ml-2 text-gold">↗</span></a></div>
          <button type="button" className="grid size-11 place-items-center rounded-full border border-navy/15 text-xl text-navy md:hidden" aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'} aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? '×' : '☰'}</button>
        </nav>
        {menuOpen && <div className="border-t border-navy/10 bg-white px-5 py-4 md:hidden"><div className="mx-auto flex max-w-7xl flex-col gap-1 text-sm font-medium"><a className="rounded-lg px-3 py-3 hover:bg-paper" href="/#destinations" onClick={closeMenu}>Destinations</a><a className="rounded-lg px-3 py-3 hover:bg-paper" href="/services" onClick={closeMenu}>All services</a><a className="rounded-lg px-3 py-3 hover:bg-paper" href="/hotels" onClick={closeMenu}>Hotels & lounges</a><a className="rounded-lg px-3 py-3 hover:bg-paper" href="/opportunities" onClick={closeMenu}>Scholarships & opportunities</a><a className="rounded-lg px-3 py-3 hover:bg-paper" href="/#how-it-works" onClick={closeMenu}>How it works</a><a className="rounded-lg px-3 py-3 hover:bg-paper" href="/#about" onClick={closeMenu}>About SwiftLux</a><a className="rounded-lg px-3 py-3 hover:bg-paper" href="/account" onClick={closeMenu}>My trips / Sign in</a><a className="mt-2 rounded-full bg-navy px-5 py-3 text-center font-bold text-white" href="/#contact" onClick={closeMenu}>Talk to an advisor</a></div></div>}
      </header>
    </>
  );
}

function Hero() {
  const [activeScene, setActiveScene] = useState(0);
  const [scenes, setScenes] = useState(heroScenes);
  useEffect(() => {
    apiRequest('/banners', { query: { placement: 'HOMEPAGE_HERO', limit: 10 }, auth: false })
      .then((result) => {
        const banners = (result.data || []).filter((item) => item.imageUrl).map((item) => ({ title: item.title, subtitle: item.subtitle, imageUrl: item.imageUrl, alt: item.title }));
        if (banners.length) { setScenes(banners); setActiveScene(0); }
      })
      .catch(() => {});
  }, []);
  useEffect(() => {
    const timer = window.setInterval(() => setActiveScene((current) => (current + 1) % scenes.length), 5500);
    return () => window.clearInterval(timer);
  }, [scenes.length]);
  const previousScene = () => setActiveScene((current) => (current - 1 + scenes.length) % scenes.length);
  const nextScene = () => setActiveScene((current) => (current + 1) % scenes.length);
  const activeSceneData = scenes[activeScene] || {};
  const hasPublishedHero = Boolean(scenes[0]?.imageUrl);
  return (
    <section id="home" className="relative isolate overflow-hidden bg-navy text-white">
      {scenes.map((scene, index) => <img key={scene.imageUrl || scene.image} src={scene.imageUrl || `https://images.unsplash.com/${scene.image}?auto=format&fit=crop&w=1800&q=85`} alt={index === activeScene ? scene.alt : ''} aria-hidden={index !== activeScene} fetchPriority={index === 0 ? 'high' : 'auto'} className={`absolute inset-0 -z-20 h-full w-full object-cover transition-opacity duration-[1600ms] ${index === activeScene ? 'hero-scene-active opacity-100' : 'opacity-0'}`} />)}
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-navy/95 via-navy/80 to-navy/35" />
      <div className="hero-glow absolute -right-32 top-16 -z-10 h-[32rem] w-[32rem] rounded-full blur-3xl" />
      <div className="mx-auto grid min-h-[670px] max-w-7xl items-center gap-12 px-5 py-20 lg:grid-cols-[1.05fr_.75fr] lg:px-10 lg:py-24">
        <div className="max-w-2xl">
          <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-[10px] font-bold uppercase tracking-[.2em] text-gold-light"><span aria-hidden="true">✦</span> Guiding Journeys, Creating Futures.</p>
          <h1 className="display text-5xl font-semibold leading-[1.06] tracking-[-.05em] sm:text-6xl lg:text-7xl">{hasPublishedHero ? activeSceneData.title : <>Your next journey starts with <span className="bg-gradient-to-r from-gold-light via-white to-gold-light bg-clip-text text-transparent">the right guidance.</span></>}</h1>
          <p className="mt-6 max-w-xl text-base leading-7 text-white/80 sm:text-lg">{hasPublishedHero ? activeSceneData.subtitle : 'Visa support, flight and hotel requests, and personal travel advice for individuals and families.'}</p>
          <div className="mt-8 flex flex-wrap gap-3"><a href="#destinations" className="flash-cta rounded-full px-6 py-4 text-sm font-extrabold text-navy">Places to explore <span className="ml-2">↗</span></a><a href="#services" className="rounded-full border border-white/45 bg-white/5 px-6 py-4 text-sm font-semibold text-white shadow-lg shadow-black/10 backdrop-blur-sm transition hover:-translate-y-0.5 hover:border-gold hover:bg-white/10">Explore services <span className="ml-2">↓</span></a></div>
          <div className="mt-10 flex flex-wrap gap-x-6 gap-y-3 text-xs font-medium text-white/80"><span><span className="mr-2 text-gold">✓</span>Personal support</span><span><span className="mr-2 text-gold">✓</span>Clear next steps</span><span><span className="mr-2 text-gold">✓</span>No account needed</span></div>
          <div className="mt-6 flex items-center gap-3 text-[10px] text-white/75"><span className="font-semibold text-gold-light">{scenes[activeScene]?.title}</span><div className="ml-1 flex gap-1.5" aria-label="Choose a hero image">{scenes.map((scene, index) => <button key={scene.imageUrl || scene.image} type="button" onClick={() => setActiveScene(index)} aria-label={`Show image: ${scene.title}`} aria-pressed={activeScene === index} className={`h-1.5 rounded-full transition-all ${activeScene === index ? 'w-6 bg-gold' : 'w-1.5 bg-white/60 hover:bg-white'}`} />)}</div><div className="ml-auto flex gap-1"><button type="button" onClick={previousScene} aria-label="Previous hero image" className="grid size-8 place-items-center rounded-full border border-white/30 hover:bg-white/10">‹</button><button type="button" onClick={nextScene} aria-label="Next hero image" className="grid size-8 place-items-center rounded-full border border-white/30 hover:bg-white/10">›</button></div></div>
        </div>
        <div className="hero-plan-card relative overflow-hidden rounded-3xl border-t-4 border-gold bg-white p-6 text-navy shadow-2xl shadow-black/30 ring-1 ring-white/35 sm:p-8">
          <p className="text-[10px] font-bold uppercase tracking-[.2em] text-gold">Start here</p>
          <h2 className="display mt-2 text-2xl font-bold">What are you planning?</h2>
          <p className="mt-2 text-sm leading-6 text-navy/60">Choose a service and tell us a little about your plans.</p>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {services.map((service) => <a key={service.number} href="#contact" className="group flex items-center gap-3 rounded-xl border border-navy/10 p-4 transition hover:border-gold hover:bg-paper"><span className="grid size-10 shrink-0 place-items-center rounded-full bg-gold/15 text-lg text-navy">{['✧', '✈', '⌂', '◎'][Number(service.number) - 1]}</span><span><span className="block text-xs font-bold">{service.title}</span><span className="mt-1 block text-[10px] text-navy/55">Start an enquiry <span className="text-gold group-hover:translate-x-1">→</span></span></span></a>)}
          </div>
          <a className="mt-5 flex items-center justify-center rounded-xl bg-navy px-5 py-4 text-sm font-bold text-white transition hover:bg-navy-light" href="#contact">Tell us what you need <span className="ml-2 text-gold">↗</span></a>
          <p className="mt-3 text-center text-[10px] text-navy/50">A real advisor will follow up. No instant or confirmed bookings.</p>
        </div>
      </div>
      <div className="hero-ribbon border-t border-white/20"><div className="mx-auto grid max-w-7xl gap-4 px-5 py-5 text-center text-xs font-semibold tracking-wide text-white sm:grid-cols-3 lg:px-10"><p>VISIT, TOURIST, STUDENT &amp; WORK VISAS</p><p className="text-gold">✦ PERSONAL TRAVEL SUPPORT ✦</p><p>FLIGHT, HOTEL &amp; ROUTE ADVICE</p></div></div>
    </section>
  );
}

function BookingBar({ onPlan }) {
  const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  function submitPlan(event) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    onPlan({ destination: String(values.get('destination') || '').trim(), departure: values.get('departure') || '', returnDate: values.get('returnDate') || '' });
    document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' });
  }
  return <div className="relative z-10 mx-auto -mt-8 max-w-7xl px-5 lg:px-10"><form onSubmit={submitPlan} className="grid gap-4 rounded-2xl border border-gold/30 bg-white p-5 shadow-2xl shadow-navy/15 ring-1 ring-white sm:grid-cols-2 sm:p-6 lg:grid-cols-[1.25fr_1fr_1fr_auto] lg:items-end lg:gap-5"><div className="sm:col-span-2 lg:col-span-1"><p className="text-[10px] font-bold uppercase tracking-[.18em] text-gold">Start planning</p><label className="mt-2 block text-xs font-bold text-navy">Where would you like to go?<input required name="destination" className="mt-2 w-full rounded-lg border border-navy/15 px-3 py-3 text-sm font-normal outline-none placeholder:text-navy/40 focus:border-gold focus:ring-2 focus:ring-gold/20" placeholder="City or country" /></label></div><label className="text-xs font-bold text-navy">Departure date<input name="departure" type="date" min={today} className="mt-2 w-full rounded-lg border border-navy/15 bg-white px-3 py-3 text-sm font-normal outline-none focus:border-gold focus:ring-2 focus:ring-gold/20" /></label><label className="text-xs font-bold text-navy">Return date<input name="returnDate" type="date" min={today} className="mt-2 w-full rounded-lg border border-navy/15 bg-white px-3 py-3 text-sm font-normal outline-none focus:border-gold focus:ring-2 focus:ring-gold/20" /></label><button type="submit" className="flash-cta rounded-full px-6 py-3.5 text-sm font-extrabold text-navy">Continue enquiry <span className="ml-2">→</span></button><p className="text-[10px] leading-4 text-navy/50 sm:col-span-2 lg:col-span-4">Your dates are preferences for an enquiry. A SwiftLux advisor will check options with you; this does not confirm a booking.</p></form></div>;
}

function Destinations() {
  const samplePlaces = [
    { name: 'London', note: 'A classic city escape', image: 'photo-1513635269975-59663e0ac1ad', alt: 'London skyline and the River Thames' },
    { name: 'Toronto', note: 'City life, your way', image: 'photo-1517935706615-2717063c2225', alt: 'Toronto skyline at dusk' },
    { name: 'Dubai', note: 'Discover something new', image: 'photo-1512453979798-5ea266f8880c', alt: 'Dubai skyline at twilight' },
  ];
  const [apiPlaces, setApiPlaces] = useState([]);
  // The public destinations endpoint accepts pagination only; featured is a service-catalog filter.
  useEffect(() => { apiRequest('/destinations', { query: { limit: 3 }, auth: false }).then((result) => setApiPlaces(result.data || [])).catch(() => setApiPlaces([])); }, []);
  const places = apiPlaces.length ? apiPlaces : samplePlaces;
  return <section id="destinations" data-reveal className="bg-white px-5 py-20 lg:px-10 lg:py-28"><div className="mx-auto max-w-7xl"><div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end"><div><p className="text-[10px] font-bold uppercase tracking-[.24em] text-gold">A little inspiration</p><h2 className="display mt-4 text-3xl font-semibold tracking-[-.04em] sm:text-5xl">Places to explore</h2></div><p className="max-w-md text-sm leading-6 text-navy/60">Have somewhere else in mind? Tell us about it and we will help you explore your options.</p></div><div className="mt-10 grid gap-5 sm:grid-cols-3">{places.map((place, index) => <a href="#contact" key={place.id || place.name} data-reveal className="destination-card group relative h-72 overflow-hidden rounded-2xl bg-navy text-white shadow-lg shadow-navy/10 transition duration-500 hover:-translate-y-2 hover:shadow-2xl sm:h-80">{place.imageUrl ? <img src={place.imageUrl} alt={place.name} loading="lazy" className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-110" /> : <Photo id={place.image || samplePlaces[index % samplePlaces.length].image} alt={place.alt || place.name} className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-110" />}<span className="absolute inset-0 bg-gradient-to-t from-navy/90 via-navy/10 to-transparent transition group-hover:from-navy/95" /><span className="absolute left-5 top-5 rounded-full border border-white/50 bg-white/90 px-3 py-1 text-[10px] font-bold text-navy shadow">0{index + 1} · EXPLORE</span><span className="absolute inset-x-0 bottom-0 p-6"><span className="display block text-2xl font-bold">{place.name}</span><span className="mt-1 block text-xs text-white/80">{place.countryCode || place.note || 'Discover a new destination'}</span><span className="mt-4 inline-flex items-center text-xs font-bold text-gold-light">Ask about travel options <span className="ml-2">↗</span></span></span></a>)}</div></div></section>;
}

const exploreTypes = [
  { id: 'destinations', label: 'Destinations', path: '/destinations' },
  { id: 'promotions', label: 'Offers', path: '/promotions' },
  { id: 'opportunities', label: 'Study & work', path: '/opportunities' },
  { id: 'hotels', label: 'Hotels', path: '/hotels' },
  { id: 'lounges', label: 'Airport lounges', path: '/lounges' },
  { id: 'blog-posts', label: 'Travel insights', path: '/blog-posts' },
  { id: 'pages', label: 'Travel guides', path: '/pages' },
];

function PublicExplore({ initialId = 'destinations', standalone = false }) {
  const navigate = useNavigate();
  const [type, setType] = useState(() => exploreTypes.find((item) => item.id === initialId) || exploreTypes[0]);
  const [rows, setRows] = useState([]);
  const [selected, setSelected] = useState(null);
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [blogCategories, setBlogCategories] = useState([]);
  const [category, setCategory] = useState('');
  const [filterDraft, setFilterDraft] = useState({ search: '', country: '', city: '', airportCode: '', countryCode: '', opportunityType: '', featured: '' });
  const [activeFilters, setActiveFilters] = useState({ search: '', country: '', city: '', airportCode: '', countryCode: '', opportunityType: '', featured: '' });
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [viewMode, setViewMode] = useState('grid');

  useEffect(() => {
    apiRequest('/blog-categories', { auth: false }).then((result) => setBlogCategories(result.data || [])).catch(() => setBlogCategories([]));
  }, []);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setSelected(null);
    setDetail(null);
    const query = { limit: 30 };
    if (activeFilters.search) query.search = activeFilters.search;
    if (activeFilters.featured) query.featured = activeFilters.featured;
    if (['hotels', 'lounges', 'opportunities'].includes(type.id) && activeFilters.country) query.country = activeFilters.country;
    if (['hotels', 'lounges'].includes(type.id) && activeFilters.city) query.city = activeFilters.city;
    if (type.id === 'lounges' && activeFilters.airportCode) query.airportCode = activeFilters.airportCode;
    if (type.id === 'destinations' && activeFilters.countryCode) query.countryCode = activeFilters.countryCode;
    if (type.id === 'opportunities' && activeFilters.opportunityType) query.type = activeFilters.opportunityType;
    if (type.id === 'blog-posts' && category) query.category = category;
    apiRequest(type.path, { query, auth: false })
      .then((result) => { if (active) setRows(result.data || []); })
      .catch((problem) => { if (active) { setRows([]); setError(problem.message); } })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [type, category, activeFilters, refreshVersion]);

  function applyFilters(event) {
    event.preventDefault();
    setActiveFilters({ ...filterDraft });
  }

  function clearFilters() {
    const empty = { search: '', country: '', city: '', airportCode: '', countryCode: '', opportunityType: '', featured: '' };
    setFilterDraft(empty);
    setActiveFilters(empty);
    setCategory('');
  }

  async function openItem(item) {
    setSelected(item);
    setDetail(null);
    if (!item.slug) return;
    try {
      const result = await apiRequest(`${type.path}/${encodeURIComponent(item.slug)}`, { auth: false });
      setDetail(result.data);
    } catch {
      setDetail(item);
    }
  }

  const titleOf = (item) => item.title || item.name || item.question || 'SwiftLux update';
  const summaryOf = (item) => item.excerpt || item.shortDescription || item.subtitle || item.offerDetails || item.summary || item.description || item.answer || '';
  const imageOf = (item) => item.imageUrl || item.imageUrls?.[0] || item.bannerUrl || item.featuredImageUrl;
  const details = detail || selected;

  function requestBooking(item) {
    const params = new URLSearchParams();
    if (type.id === 'hotels') {
      params.set('type', 'HOTEL');
      params.set('name', item.name || '');
      params.set('location', [item.city, item.country].filter(Boolean).join(', '));
      params.set('room', item.roomTypes?.[0]?.name || '');
    } else if (type.id === 'lounges') {
      params.set('type', 'LOUNGE');
      params.set('name', item.name || '');
      params.set('airport', [item.airportCode, item.airportName, item.terminal].filter(Boolean).join(' · '));
    } else {
      params.set('type', 'CONSULTATION');
      params.set('topic', ['SCHOLARSHIP', 'STUDY', 'TRAINING'].includes(item.type) ? 'STUDY' : 'WORK');
      params.set('listing', item.title || '');
    }
    navigate(`/book?${params.toString()}`);
  }

  const priceOf = (item) => item.priceFromKobo == null
    ? null
    : `${item.currency || 'NGN'} ${(item.priceFromKobo / 100).toLocaleString(undefined, { minimumFractionDigits: 2 })}`;

  return (
    <section data-reveal className={`bg-paper px-5 py-20 lg:px-10 lg:py-28 ${standalone ? 'min-h-[70vh] is-visible' : ''}`}>
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[.24em] text-gold">{standalone ? 'SwiftLux listings' : 'More from SwiftLux'}</p>
            <h1 className="display mt-4 text-3xl font-semibold tracking-[-.04em] sm:text-5xl">{standalone ? type.label : 'Explore, prepare, discover'}</h1>
          </div>
          <p className="max-w-md text-sm leading-6 text-navy/60">Browse current travel ideas, scholarships, accommodation, lounges, and updates. Hotel and lounge submissions are booking requests; an advisor confirms supplier availability with you.</p>
        </div>
        <div className="mt-8 flex flex-wrap gap-2">
          {exploreTypes.map((item) => <button key={item.id} onClick={() => { setType(item); setCategory(''); }} aria-pressed={type.id === item.id} className={`rounded-full px-4 py-2.5 text-xs font-bold transition ${type.id === item.id ? 'bg-navy text-white' : 'border border-navy/10 bg-white text-navy/60 hover:border-gold'}`}>{item.label}</button>)}
        </div>
        <form onSubmit={applyFilters} className="mt-5 grid gap-3 rounded-2xl border border-navy/10 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="text-[10px] font-bold">Search<input value={filterDraft.search} onChange={(event) => setFilterDraft((current) => ({ ...current, search: event.target.value }))} maxLength="150" className="mt-2 w-full rounded-lg border border-navy/10 px-3 py-2.5 text-xs font-normal" placeholder={`Search ${type.label.toLowerCase()}`} /></label>
          {['hotels', 'lounges', 'opportunities'].includes(type.id) && <label className="text-[10px] font-bold">Country<input value={filterDraft.country} onChange={(event) => setFilterDraft((current) => ({ ...current, country: event.target.value }))} maxLength="120" className="mt-2 w-full rounded-lg border border-navy/10 px-3 py-2.5 text-xs font-normal" placeholder="Any country" /></label>}
          {['hotels', 'lounges'].includes(type.id) && <label className="text-[10px] font-bold">City<input value={filterDraft.city} onChange={(event) => setFilterDraft((current) => ({ ...current, city: event.target.value }))} maxLength="120" className="mt-2 w-full rounded-lg border border-navy/10 px-3 py-2.5 text-xs font-normal" placeholder="Any city" /></label>}
          {type.id === 'lounges' && <label className="text-[10px] font-bold">Airport code<input value={filterDraft.airportCode} onChange={(event) => setFilterDraft((current) => ({ ...current, airportCode: event.target.value.toUpperCase() }))} maxLength="8" className="mt-2 w-full rounded-lg border border-navy/10 px-3 py-2.5 text-xs font-normal" placeholder="e.g. LOS" /></label>}
          {type.id === 'destinations' && <label className="text-[10px] font-bold">Country code<input value={filterDraft.countryCode} onChange={(event) => setFilterDraft((current) => ({ ...current, countryCode: event.target.value.toUpperCase() }))} maxLength="2" className="mt-2 w-full rounded-lg border border-navy/10 px-3 py-2.5 text-xs font-normal" placeholder="e.g. NG" /></label>}
          {type.id === 'opportunities' && <label className="text-[10px] font-bold">Opportunity type<select value={filterDraft.opportunityType} onChange={(event) => setFilterDraft((current) => ({ ...current, opportunityType: event.target.value }))} className="mt-2 w-full rounded-lg border border-navy/10 bg-white px-3 py-2.5 text-xs font-normal"><option value="">All types</option>{['SCHOLARSHIP', 'JOB', 'STUDY', 'WORK', 'INTERNSHIP', 'TRAINING', 'TRAVEL', 'OTHER'].map((value) => <option key={value} value={value}>{value.replaceAll('_', ' ')}</option>)}</select></label>}
          <label className="text-[10px] font-bold">Featured<select value={filterDraft.featured} onChange={(event) => setFilterDraft((current) => ({ ...current, featured: event.target.value }))} className="mt-2 w-full rounded-lg border border-navy/10 bg-white px-3 py-2.5 text-xs font-normal"><option value="">All listings</option><option value="true">Featured only</option><option value="false">Not featured</option></select></label>
          <div className="flex flex-wrap items-end gap-2 lg:col-span-2"><button type="submit" className="rounded-full bg-navy px-5 py-2.5 text-xs font-bold text-white">Apply filters</button><button type="button" onClick={clearFilters} className="rounded-full border border-navy/15 px-4 py-2.5 text-xs font-bold text-navy">Clear</button><button type="button" onClick={() => setRefreshVersion((current) => current + 1)} disabled={loading} className="ml-auto rounded-full border border-navy/15 px-4 py-2.5 text-xs font-bold text-navy disabled:opacity-50" aria-label={`Refresh ${type.label}`} title="Refresh listings">Refresh ↻</button></div>
        </form>
        <div className="mt-4 flex items-center justify-end gap-2" role="group" aria-label="Listing layout">
          <span className="mr-1 text-[10px] font-semibold text-navy/50">View</span>
          <button type="button" onClick={() => setViewMode('grid')} aria-pressed={viewMode === 'grid'} className={`rounded-full px-4 py-2 text-xs font-bold ${viewMode === 'grid' ? 'bg-navy text-white' : 'border border-navy/15 bg-white text-navy'}`}>Grid</button>
          <button type="button" onClick={() => setViewMode('list')} aria-pressed={viewMode === 'list'} className={`rounded-full px-4 py-2 text-xs font-bold ${viewMode === 'list' ? 'bg-navy text-white' : 'border border-navy/15 bg-white text-navy'}`}>Flex / list</button>
        </div>
        {type.id === 'blog-posts' && blogCategories.length > 0 && <label className="mt-4 inline-block text-[10px] font-bold">Filter insights by topic<select value={category} onChange={(event) => setCategory(event.target.value)} className="ml-3 rounded-lg border border-navy/10 bg-white px-3 py-2 text-xs"><option value="">All topics</option>{blogCategories.map((item) => <option key={item.id} value={item.slug}>{item.name}</option>)}</select></label>}
        {error && <p role="status" className="mt-5 rounded-xl bg-white p-4 text-xs text-navy/55">Listings are temporarily unavailable. Please try again shortly.</p>}
        <div className={`mt-6 ${viewMode === 'grid' ? 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3' : 'flex flex-col gap-3'}`}>
          {rows.map((item) => <button key={item.id} onClick={() => openItem(item)} className={`group overflow-hidden rounded-2xl border border-navy/10 bg-white text-left shadow-sm transition hover:shadow-lg ${viewMode === 'grid' ? 'hover:-translate-y-1' : 'flex w-full items-stretch'}`}>
            {imageOf(item) ? <img src={imageOf(item)} alt="" loading="lazy" className={`object-cover transition duration-500 group-hover:scale-[1.03] ${viewMode === 'grid' ? 'h-44 w-full' : 'h-auto min-h-36 w-32 shrink-0 sm:w-48'}`} /> : <div className={`place-items-center bg-gradient-to-br from-navy to-[#234568] text-4xl text-gold ${viewMode === 'grid' ? 'grid h-44' : 'grid min-h-36 w-32 shrink-0 sm:w-48'}`}>✦</div>}
            <div className={`min-w-0 flex-1 ${viewMode === 'grid' ? 'p-5' : 'p-4 sm:p-5'}`}>
              <p className="text-[9px] font-bold uppercase tracking-widest text-gold">{type.label}{item.country ? ` · ${item.country}` : ''}{item.city ? ` · ${item.city}` : ''}{item.airportCode ? ` · ${item.airportCode}` : ''}</p>
              <h2 className="display mt-2 line-clamp-2 font-bold">{titleOf(item)}</h2>
              <p className="mt-2 line-clamp-3 text-xs leading-5 text-navy/60">{summaryOf(item)}</p>
              {priceOf(item) && <p className="mt-3 text-xs font-bold">From {priceOf(item)}</p>}
              {item.opportunityStatus && <p className="mt-3 text-[10px] font-bold uppercase text-emerald-800">{item.opportunityStatus.replaceAll('_', ' ')}</p>}
              <span className="mt-4 inline-flex text-xs font-bold text-navy group-hover:text-gold">View details <span className="ml-2">→</span></span>
            </div>
          </button>)}
          {!loading && !rows.length && !error && <div className={`rounded-2xl border border-dashed border-navy/15 bg-white/60 p-6 text-xs text-navy/50 ${viewMode === 'grid' ? 'sm:col-span-2 lg:col-span-3' : ''}`}>No published {type.label.toLowerCase()} are available yet.</div>}
        </div>
        {loading && <p className="mt-5 text-xs text-navy/50">Loading {type.label.toLowerCase()}...</p>}
      </div>
      {details && <div className="fixed inset-0 z-40 grid place-items-center bg-navy/65 p-4" role="presentation" onClick={() => { setSelected(null); setDetail(null); }}>
        <article role="dialog" aria-modal="true" aria-label={titleOf(details)} onClick={(event) => event.stopPropagation()} className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-9">
          {imageOf(details) && <img src={imageOf(details)} alt="" className="mb-5 h-52 w-full rounded-2xl object-cover" />}
          <div className="flex items-start justify-between gap-4"><div><p className="text-[10px] font-bold uppercase tracking-widest text-gold">{type.label}</p><h2 className="display mt-2 text-2xl font-bold">{titleOf(details)}</h2></div><button onClick={() => { setSelected(null); setDetail(null); }} className="grid size-9 shrink-0 place-items-center rounded-full bg-paper text-xl" aria-label="Close details">×</button></div>
          <p className="mt-5 whitespace-pre-line text-sm leading-7 text-navy/70">{details.description || details.content || details.answer || summaryOf(details)}</p>
          {Array.isArray(details.popularCities) && <div className="mt-5"><h3 className="text-xs font-bold">Popular cities</h3><p className="mt-2 text-xs text-navy/60">{details.popularCities.join(' · ')}</p></div>}
          {Array.isArray(details.facilities) && <div className="mt-5"><h3 className="text-xs font-bold">Facilities</h3><p className="mt-2 text-xs text-navy/60">{details.facilities.join(' · ')}</p></div>}
          {Array.isArray(details.services) && <div className="mt-5"><h3 className="text-xs font-bold">Lounge services</h3><p className="mt-2 text-xs text-navy/60">{details.services.join(' · ')}</p></div>}
          {Array.isArray(details.roomTypes) && details.roomTypes.length > 0 && <div className="mt-5"><h3 className="text-xs font-bold">Room types</h3><div className="mt-2 grid gap-2 sm:grid-cols-2">{details.roomTypes.map((room) => <div key={room.name} className="rounded-xl bg-paper p-3"><p className="text-xs font-bold">{room.name}</p>{room.description && <p className="mt-1 text-xs text-navy/60">{room.description}</p>}{room.amenities?.length > 0 && <p className="mt-2 text-[10px] text-navy/50">{room.amenities.join(' · ')}</p>}</div>)}</div></div>}
          {details.deadline && <p className="mt-4 text-xs font-semibold">Deadline: {new Date(details.deadline).toLocaleDateString()}</p>}
          {details.eligibility && <div className="mt-4"><h3 className="text-xs font-bold">Eligibility</h3><p className="mt-2 whitespace-pre-line text-xs leading-5 text-navy/65">{details.eligibility}</p></div>}
          {details.applicationInstructions && <div className="mt-4"><h3 className="text-xs font-bold">How to apply</h3><p className="mt-2 whitespace-pre-line text-xs leading-5 text-navy/65">{details.applicationInstructions}</p></div>}
          {details.termsAndConditions && <p className="mt-5 whitespace-pre-line text-xs leading-6 text-navy/55">{details.termsAndConditions}</p>}
          {details.externalUrl && <a href={details.externalUrl} target="_blank" rel="noreferrer" className="mt-7 inline-flex rounded-full border border-navy/15 px-6 py-3 text-xs font-bold text-navy">Apply on provider site ↗</a>}
          {['hotels', 'lounges', 'opportunities'].includes(type.id) && <button type="button" onClick={() => requestBooking(details)} className="flash-cta mt-7 ml-2 inline-flex rounded-full px-6 py-3 text-xs font-bold text-navy">{type.id === 'opportunities' ? 'Ask an advisor about this' : 'Request this booking'} <span className="ml-2">→</span></button>}
          {!['hotels', 'lounges', 'opportunities'].includes(type.id) && <a href="#contact" onClick={() => { setSelected(null); setDetail(null); }} className="flash-cta mt-7 inline-flex rounded-full px-6 py-3 text-xs font-bold text-navy">Ask SwiftLux about this <span className="ml-2">→</span></a>}
        </article>
      </div>}
    </section>
  );
}

const testimonialPreviews = [
  { quote: '“Add a real client story here about the care they received while planning their journey.”', name: 'Client testimonial', service: 'Visa guidance' },
  { quote: '“Share how the SwiftLux team made travel options and next steps easier to understand.”', name: 'Client testimonial', service: 'Travel planning' },
  { quote: '“Use a verified customer comment about the support they received from first enquiry onward.”', name: 'Client testimonial', service: 'Personal consultation' },
];

function TestimonialCarousel() {
  const [activeReview, setActiveReview] = useState(0);
  const [apiReviews, setApiReviews] = useState([]);
  useEffect(() => { apiRequest('/testimonials', { query: { limit: 10 }, auth: false }).then((result) => setApiReviews(result.data || [])).catch(() => setApiReviews([])); }, []);
  const reviews = apiReviews.length ? apiReviews.map((item) => ({ quote: item.quote, name: item.displayName || item.customerName, service: item.serviceName, rating: item.rating })) : testimonialPreviews;
  const review = reviews[activeReview % reviews.length];
  const move = (direction) => setActiveReview((index) => (index + direction + reviews.length) % reviews.length);
  return <section data-reveal className="overflow-hidden bg-navy px-5 py-16 text-white lg:px-10 lg:py-20"><div className="mx-auto grid max-w-7xl items-center gap-8 md:grid-cols-[.75fr_1.25fr]"><div><p className="text-[10px] font-bold uppercase tracking-[.24em] text-gold">Words from our clients</p><h2 className="display mt-4 text-3xl font-semibold tracking-[-.04em] sm:text-4xl">Thoughtful support makes a difference.</h2><p className="mt-4 max-w-sm text-xs leading-5 text-white/55">{apiReviews.length ? 'Approved SwiftLux client feedback.' : 'Preview layout only. Approved testimonials from the content library will appear here.'}</p></div><div className="rounded-2xl bg-white p-6 text-navy shadow-xl sm:p-8" aria-live="polite"><div className="flex items-center justify-between gap-3"><span className="rounded-full bg-gold/20 px-3 py-1.5 text-[9px] font-bold uppercase tracking-wider text-navy">{apiReviews.length ? 'Verified client story' : 'Sample copy'}</span><span className="text-xs text-navy/50">{(activeReview % reviews.length) + 1} / {reviews.length}</span></div><div className="mt-6 text-4xl leading-none text-gold" aria-hidden="true">“</div><blockquote className="display mt-2 min-h-20 text-lg font-medium leading-7 sm:text-xl">{review.quote}</blockquote><div className="mt-5 flex items-end justify-between gap-4 border-t border-navy/10 pt-4"><div><p className="text-xs font-bold">{review.name}</p><p className="mt-1 text-[10px] text-navy/55">{review.service}{review.rating ? ` · ${review.rating}/5` : ''}</p></div><div className="flex gap-2"><button type="button" onClick={() => move(-1)} className="grid size-9 place-items-center rounded-full border border-navy/15 transition hover:border-gold hover:bg-paper" aria-label="Previous testimonial">←</button><button type="button" onClick={() => move(1)} className="grid size-9 place-items-center rounded-full bg-navy text-white transition hover:bg-navy-light" aria-label="Next testimonial">→</button></div></div></div></div></section>;
}

function Services() {
  const [apiServices, setApiServices] = useState([]);
  useEffect(() => { apiRequest('/services', { query: { limit: 12 }, auth: false }).then((result) => setApiServices(result.data || [])).catch(() => setApiServices([])); }, []);
  const listedServices = apiServices.length ? apiServices : services;
  return (
    <section id="services" data-reveal className="mx-auto max-w-7xl px-5 py-20 lg:px-10 lg:py-28">
      <div className="mx-auto max-w-2xl text-center"><p className="text-[10px] font-bold uppercase tracking-[.24em] text-gold">How SwiftLux can help</p><h2 className="display mt-4 text-3xl font-semibold tracking-[-.04em] sm:text-5xl">Travel support for the steps ahead</h2><p className="mt-4 text-sm leading-6 text-navy/60">Choose the support you need. We will listen, explain your options, and help you plan your next move.</p></div>
      <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{listedServices.map((service, index) => <article key={service.id || service.number || service.slug} className="service-card group overflow-hidden rounded-2xl border border-navy/10 bg-white transition duration-300 hover:-translate-y-2"><div className="relative h-48 overflow-hidden"><Photo id={service.image || services[index % services.length].image} alt={service.alt || service.name || service.title || 'SwiftLux travel service'} className="h-full w-full object-cover transition duration-700 group-hover:scale-110" /><span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-navy shadow">{service.category?.name || service.category || service.number || `0${index + 1}`}</span></div><div className="p-5"><h3 className="display text-lg font-bold">{service.name || service.title}</h3><p className="mt-2 min-h-14 text-xs leading-5 text-navy/60">{service.shortDescription || service.description}</p><a className="mt-4 inline-flex items-center text-xs font-bold text-navy transition group-hover:text-gold" href="#contact">Ask us about this <span className="ml-2 text-gold">↗</span></a></div></article>)}</div>
    </section>
  );
}

function About() {
  return (
    <section id="about" data-reveal className="bg-[#f0ede6] px-5 py-20 lg:px-10 lg:py-28"><div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-2"><div className="relative"><Photo id="photo-1530789253388-582c481c54b0" alt="Traveler taking in a dramatic mountain view" className="h-[380px] w-full rounded-3xl object-cover sm:h-[480px]" /><div className="absolute -bottom-5 right-4 rounded-2xl bg-gold p-5 text-navy shadow-lg sm:right-8"><p className="text-[9px] font-bold uppercase tracking-[.18em]">Our promise</p><p className="display mt-1 text-lg font-bold">Your goals come first.</p></div></div><div className="lg:pl-5"><p className="text-[10px] font-bold uppercase tracking-[.24em] text-gold">About SwiftLux</p><h2 className="display mt-4 text-3xl font-semibold leading-tight tracking-[-.04em] sm:text-5xl">A caring partner for your global plans.</h2><p className="mt-6 text-sm leading-7 text-navy/65">SWIFTLUX CONSULT LTD is a travel and immigration consultancy specializing in visit, tourist, student, and work visa guidance, flight and hotel reservation requests, and personalized route advice. We help clients choose a path and understand each step with clarity, care, and professionalism.</p><p className="mt-4 text-sm leading-7 text-navy/65">Our mission is to guide individuals and families toward the right travel and migration pathways, always putting each client's goals and wellbeing first.</p><div className="mt-7 border-l-2 border-gold pl-5"><p className="display text-lg font-semibold">“Guiding Journeys, Creating Futures.”</p><p className="mt-2 text-xs text-navy/55">A clear conversation can be the start of something new.</p></div><a href="#contact" className="mt-8 inline-flex rounded-full bg-navy px-6 py-4 text-sm font-bold text-white hover:bg-navy-light">Meet with an advisor <span className="ml-2 text-gold">↗</span></a></div></div></section>
  );
}

const visaGuides = {
  VISIT: { title: 'Visiting family or friends', intro: 'Planning a short visit? Start by being clear about your reason for travel, expected dates, and who you plan to visit.', points: ['Clarify your travel purpose and likely dates.', 'Ask which documents are relevant to your destination and situation.', 'Plan enough time to gather documents and complete the application process.'] },
  TOURISM: { title: 'Exploring a new destination', intro: 'A well-planned holiday starts with a realistic itinerary and an understanding of the entry process for your destination.', points: ['Choose a travel window and rough itinerary.', 'Review current entry requirements for your passport and destination.', 'Coordinate your travel plans with the visa processing timeline.'] },
  STUDY: { title: 'Preparing to study abroad', intro: 'Study plans often involve several moving parts. SwiftLux can help you understand the travel and visa steps alongside your education plans.', points: ['Keep your institution and course details together.', 'Understand the visa process that applies to your destination.', 'Build a timeline for your application, travel, and arrival.'] },
  WORK: { title: 'Exploring work pathways', intro: 'Work-related travel depends on the destination and your circumstances. Begin with a conversation about your plans and the pathway you are considering.', points: ['Gather the information you have about the role and destination.', 'Confirm which work authorization route may apply.', 'Check official requirements before making travel commitments.'] },
};

function VisaPathways() {
  const [activePath, setActivePath] = useState('VISIT');
  const guide = visaGuides[activePath];
  return <section data-reveal className="bg-[#eee9df] px-5 py-20 lg:px-10 lg:py-28"><div className="mx-auto max-w-7xl"><div className="max-w-2xl"><p className="text-[10px] font-bold uppercase tracking-[.24em] text-gold">Visa pathway guide</p><h2 className="display mt-4 text-3xl font-semibold tracking-[-.04em] sm:text-5xl">Not sure where to begin?</h2><p className="mt-4 text-sm leading-6 text-navy/60">Choose the plan closest to yours for a few practical starting points. Requirements vary by destination and personal circumstances.</p></div><div className="mt-8 grid gap-6 lg:grid-cols-[260px_1fr]"><div className="flex gap-2 overflow-x-auto lg:flex-col">{Object.keys(visaGuides).map((path) => <button type="button" key={path} onClick={() => setActivePath(path)} aria-pressed={activePath === path} className={`shrink-0 rounded-xl px-4 py-3 text-left text-xs font-bold transition lg:w-full ${activePath === path ? 'bg-navy text-white' : 'bg-white text-navy/70 hover:bg-gold/20'}`}>{path === 'VISIT' ? 'Visit family or friends' : path === 'TOURISM' ? 'Tourism and holidays' : path === 'STUDY' ? 'Study abroad' : 'Work overseas'}<span className="float-right hidden text-gold lg:inline">→</span></button>)}</div><div className="rounded-2xl bg-white p-6 shadow-sm sm:p-9"><div className="flex flex-col justify-between gap-4 sm:flex-row"><div><p className="text-[10px] font-bold uppercase tracking-[.18em] text-gold">Your starting point</p><h3 className="display mt-2 text-2xl font-bold">{guide.title}</h3></div><span className="grid size-12 place-items-center rounded-full bg-gold/15 text-xl text-navy">✦</span></div><p className="mt-4 max-w-3xl text-sm leading-6 text-navy/65">{guide.intro}</p><div className="mt-6 grid gap-3 md:grid-cols-3">{guide.points.map((point, index) => <div className="rounded-xl bg-paper p-4" key={point}><span className="text-xs font-bold text-gold">STEP 0{index + 1}</span><p className="mt-2 text-xs leading-5 text-navy/70">{point}</p></div>)}</div><p className="mt-5 text-[10px] leading-5 text-navy/45">This overview is general guidance, not a visa decision or a substitute for checking the latest official requirements.</p><a href="#contact" className="mt-5 inline-flex rounded-full bg-navy px-5 py-3 text-xs font-bold text-white hover:bg-navy-light">Discuss my plans <span className="ml-2 text-gold">↗</span></a></div></div></div></section>;
}

function TravelChecklist() {
  const checklist = ['I have a destination in mind', 'I know my approximate travel dates', 'I have checked passport validity', 'I have started gathering relevant documents'];
  const [checked, setChecked] = useState([]);
  const progress = Math.round((checked.length / checklist.length) * 100);
  function toggle(item) {
    setChecked((current) => current.includes(item) ? current.filter((entry) => entry !== item) : [...current, item]);
  }
  return <section data-reveal className="mx-auto max-w-7xl px-5 py-20 lg:px-10 lg:py-28"><div className="grid gap-10 lg:grid-cols-[.9fr_1.1fr] lg:items-center"><div><p className="text-[10px] font-bold uppercase tracking-[.24em] text-gold">A useful first step</p><h2 className="display mt-4 text-3xl font-semibold tracking-[-.04em] sm:text-5xl">Your travel readiness checklist</h2><p className="mt-4 max-w-xl text-sm leading-6 text-navy/60">A few details can make your first conversation more useful. Tick off what you have already considered; your progress stays on this page.</p><p className="mt-5 text-xs leading-5 text-navy/45">Document and entry requirements are different for every destination. Check official sources and ask us about your situation.</p></div><div className="rounded-2xl border border-navy/10 bg-white p-6 shadow-sm sm:p-8"><div className="flex items-center justify-between"><h3 className="display text-lg font-bold">Before you travel</h3><span className="text-xs font-bold text-gold">{progress}% ready</span></div><div className="mt-4 h-2 overflow-hidden rounded-full bg-paper"><div className="h-full rounded-full bg-gold transition-all duration-500" style={{ width: `${progress}%` }} /></div><div className="mt-5 space-y-2">{checklist.map((item) => <label key={item} className="flex cursor-pointer items-start gap-3 rounded-xl p-3 text-sm transition hover:bg-paper"><input type="checkbox" checked={checked.includes(item)} onChange={() => toggle(item)} className="mt-0.5 size-4 accent-[#c9a45c]" /><span className={checked.includes(item) ? 'text-navy/50 line-through' : 'text-navy/75'}>{item}</span></label>)}</div><a href="#contact" className="mt-5 inline-flex text-xs font-bold text-navy hover:text-gold">Need help getting started? Talk to SwiftLux →</a></div></div></section>;
}

function CommonQuestions() {
  const defaultQuestions = [
    ['Do I need to create an account?', 'No. You can ask a question, send an enquiry, or start a chat without signing up.'],
    ['Does an enquiry confirm a flight or hotel booking?', 'No. Flight, hotel, and lounge requests are reviewed with an advisor. Availability, price, and supplier confirmation are handled separately.'],
    ['Can SwiftLux guarantee a visa outcome?', 'No one can guarantee a visa decision. We provide guidance and help you understand the process; the relevant authority makes the final decision.'],
    ['What information should I include?', 'Tell us your destination, purpose of travel, approximate dates, and the kind of help you are looking for. You can share more details with an advisor later.'],
    ['Can I ask a quick question?', 'Yes. Use the chat button on this page to start a conversation with the SwiftLux support team.'],
  ];
  const [apiQuestions, setApiQuestions] = useState([]);
  useEffect(() => { apiRequest('/faqs', { query: { limit: 20 }, auth: false }).then((result) => setApiQuestions(result.data || [])).catch(() => setApiQuestions([])); }, []);
  const questions = apiQuestions.length ? apiQuestions.map((faq) => [faq.question, faq.answer]) : defaultQuestions;
  return <section data-reveal className="bg-white px-5 py-20 lg:px-10 lg:py-28"><div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[.7fr_1.3fr]"><div><p className="text-[10px] font-bold uppercase tracking-[.24em] text-gold">Helpful answers</p><h2 className="display mt-4 text-3xl font-semibold tracking-[-.04em] sm:text-5xl">A few things you may be wondering</h2><p className="mt-4 text-sm leading-6 text-navy/60">Still have a question? Open the chat or send us an enquiry.</p><a href="#contact" className="mt-5 inline-flex text-xs font-bold text-navy hover:text-gold">Contact our team →</a></div><div className="space-y-3">{questions.map(([question, answer]) => <details key={question} className="group rounded-xl border border-navy/10 bg-paper px-5 py-4"><summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-bold text-navy [&::-webkit-details-marker]:hidden">{question}<span className="grid size-7 shrink-0 place-items-center rounded-full bg-white text-lg font-normal text-gold transition group-open:rotate-45">+</span></summary><p className="max-w-3xl pb-1 pt-3 text-xs leading-6 text-navy/65">{answer}</p></details>)}</div></div></section>;
}

function HowItWorks() {
  return <section id="how-it-works" data-reveal className="mx-auto max-w-7xl px-5 py-20 lg:px-10 lg:py-28"><div className="flex flex-col justify-between gap-5 md:flex-row md:items-end"><div><p className="text-[10px] font-bold uppercase tracking-[.24em] text-gold">Simple, personal support</p><h2 className="display mt-4 max-w-2xl text-3xl font-semibold tracking-[-.04em] sm:text-5xl">Getting started is easy</h2></div><p className="max-w-sm text-sm leading-6 text-navy/60">No sign-up forms or complicated steps. Just tell us what you are working toward.</p></div><div className="mt-10 grid gap-4 md:grid-cols-3">{steps.map(([number, title, description], index) => <article key={number} data-reveal className={`rounded-2xl border border-navy/10 p-7 ${index === 1 ? 'bg-paper' : 'bg-white'}`}><span className="display text-4xl font-bold text-gold">{number}</span><h3 className="display mt-6 text-lg font-bold">{title}</h3><p className="mt-2 text-sm leading-6 text-navy/60">{description}</p></article>)}</div></section>;
}

function ServiceRequestForm({ initialType = 'FLIGHT', selectedListing = {}, standalone = false }) {
  const [requestType, setRequestType] = useState(initialType);
  const customer = getStoredCustomer();
  const [tripType, setTripType] = useState('RETURN');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState({ text: '', error: false });
  const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const firstName = String(values.get('firstName') || '').trim();
    const lastName = String(values.get('lastName') || '').trim();
    const contact = { firstName, lastName, email: values.get('email'), phone: String(values.get('phone') || '').trim() || undefined };
    const description = String(values.get('description') || '').trim();
    let path;
    let body;
    if (requestType === 'FLIGHT') {
      path = '/flights/requests';
      const names = String(values.get('passengers') || `${firstName} ${lastName}`).split('\n').map((name) => name.trim()).filter(Boolean);
      const passengers = names.map((name) => { const [passengerFirst, ...rest] = name.split(/\s+/); return { firstName: passengerFirst, lastName: rest.join(' ') || passengerFirst }; });
      body = { ...contact, departure: values.get('departure'), destination: values.get('destination'), tripType: values.get('tripType'), departureDate: values.get('departureDate'), ...(values.get('tripType') === 'RETURN' ? { returnDate: values.get('returnDate') } : {}), passengerCount: passengers.length, passengers, ...(values.get('travelClass') ? { travelClass: values.get('travelClass') } : {}), specialRequests: description || undefined };
    } else if (requestType === 'HOTEL') {
      path = '/hotel-reservations';
      body = { ...contact, hotelName: values.get('hotelName'), location: values.get('location'), checkIn: values.get('checkIn'), checkOut: values.get('checkOut'), guestCount: Number(values.get('guestCount')), roomCount: Number(values.get('roomCount')), roomPreference: String(values.get('roomPreference') || '').trim() || undefined, specialRequests: description || undefined };
    } else if (requestType === 'LOUNGE') {
      path = '/lounge-reservations';
      body = { ...contact, loungeName: values.get('loungeName'), airport: values.get('airport'), reservationDate: values.get('reservationDate'), preferredTime: values.get('preferredTime'), guestCount: Number(values.get('guestCount')), reservationType: values.get('reservationType'), specialRequests: description || undefined };
    } else {
      path = '/consultations';
      body = { ...contact, consultationType: values.get('consultationType'), preferredDate: values.get('preferredDate'), preferredTime: values.get('preferredTime'), mode: values.get('mode'), description };
    }
    setBusy(true); setFeedback({ text: '', error: false });
    try {
      const result = await apiRequest(path, { method: 'POST', auth: false, body });
      form.reset();
      setFeedback({
        text: `Your request was received${result.data?.reference ? ` · Reference ${result.data.reference}` : ''}. A SwiftLux advisor will follow up.${result.data?.emailSent === false ? ' We could not send a confirmation email, so please save this reference.' : ''}`,
        error: false,
      });
    } catch (problem) {
      const validation = problem.details?.map((item) => item.message).join(' ');
      setFeedback({ text: validation || problem.message || 'We could not submit your request. Please try again.', error: true });
    } finally { setBusy(false); }
  }

  const fieldClass = 'mt-2 w-full rounded-xl border border-navy/15 bg-white px-3.5 py-3 text-sm font-normal outline-none focus:border-gold focus:ring-2 focus:ring-gold/20';
  const labelClass = 'block text-xs font-bold text-navy';
  return <section id="service-request" data-reveal className={`bg-[#eee9df] px-5 py-20 lg:px-10 lg:py-28 ${standalone ? 'is-visible' : ''}`}><div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[.7fr_1.3fr]"><div><p className="text-[10px] font-bold uppercase tracking-[.24em] text-gold">Make a specific request</p><h2 className="display mt-4 text-3xl font-semibold tracking-[-.04em] sm:text-5xl">Tell us what you are looking to book.</h2><p className="mt-4 text-sm leading-6 text-navy/60">Send a flight, hotel, lounge, or consultation request with the details our team needs to start helping.</p><p className="mt-5 rounded-xl border-l-2 border-gold bg-white/70 p-4 text-xs leading-5 text-navy/60">This sends a request to SwiftLux. It does not check live availability or confirm a supplier reservation.</p></div><form onSubmit={submit} className="rounded-3xl bg-white p-5 shadow-xl shadow-navy/10 sm:p-8"><div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end"><div><p className="text-[10px] font-bold uppercase tracking-[.18em] text-gold">Request details</p><h3 className="display mt-1 text-xl font-bold">Start without an account</h3></div><label className={`${labelClass} sm:min-w-56`}>I need help with<select value={requestType} onChange={(event) => setRequestType(event.target.value)} className={fieldClass}><option value="FLIGHT">Flight request</option><option value="HOTEL">Hotel request</option><option value="LOUNGE">Airport lounge</option><option value="CONSULTATION">Consultation</option></select></label></div>{selectedListing.name && <div className="mt-5 rounded-xl border border-gold/30 bg-[#fffaf0] p-4 text-xs"><p className="font-bold">Requesting: {selectedListing.name}</p>{selectedListing.location && <p className="mt-1 text-navy/60">{selectedListing.location}</p>}{selectedListing.room && <p className="mt-1 text-navy/60">Room preference: {selectedListing.room}</p>}<p className="mt-2 text-[10px] text-navy/50">Please add your dates and guest details below.</p></div>}<div className="mt-5 grid gap-4 sm:grid-cols-2"><label className={labelClass}>First name *<input required name="firstName" defaultValue={customer?.firstName || ""} autoComplete="given-name" className={fieldClass} /></label><label className={labelClass}>Last name *<input required name="lastName" defaultValue={customer?.lastName || ""} autoComplete="family-name" className={fieldClass} /></label><label className={labelClass}>Email address *<input required type="email" name="email" defaultValue={customer?.email || ""} autoComplete="email" className={fieldClass} /></label><label className={labelClass}>Phone number<input type="tel" name="phone" defaultValue={customer?.phone || ""} autoComplete="tel" className={fieldClass} /></label></div>
    {requestType === 'FLIGHT' && <div className="mt-5 grid gap-4 sm:grid-cols-2"><label className={labelClass}>From city or airport *<input required name="departure" className={fieldClass} /></label><label className={labelClass}>Destination *<input required name="destination" className={fieldClass} /></label><label className={labelClass}>Trip type<select name="tripType" value={tripType} onChange={(event) => setTripType(event.target.value)} className={fieldClass}><option value="RETURN">Return</option><option value="ONE_WAY">One way</option></select></label><label className={labelClass}>Departure date *<input required name="departureDate" type="date" min={today} className={fieldClass} /></label>{tripType === 'RETURN' && <label className={`${labelClass} sm:col-span-2`}>Return date *<input required name="returnDate" type="date" min={today} className={fieldClass} /></label>}<label className={`${labelClass} sm:col-span-2`}>Passenger names, one per line <span className="font-normal text-navy/50">(leave blank to use the contact name)</span><textarea name="passengers" rows="2" className={fieldClass} placeholder="First and last name" /></label><label className={labelClass}>Preferred cabin<select name="travelClass" className={fieldClass}><option value="">No preference</option><option value="ECONOMY">Economy</option><option value="PREMIUM_ECONOMY">Premium economy</option><option value="BUSINESS">Business</option><option value="FIRST">First</option></select></label></div>}
    {requestType === 'HOTEL' && <div className="mt-5 grid gap-4 sm:grid-cols-2"><label className={labelClass}>Hotel name *<input required name="hotelName" defaultValue={selectedListing.name || ""} className={fieldClass} /></label><label className={labelClass}>City or location *<input required name="location" defaultValue={selectedListing.location || ""} className={fieldClass} /></label><label className={labelClass}>Check-in *<input required name="checkIn" type="date" min={today} className={fieldClass} /></label><label className={labelClass}>Check-out *<input required name="checkOut" type="date" min={today} className={fieldClass} /></label><label className={labelClass}>Guests *<input required name="guestCount" type="number" min="1" max="30" defaultValue="1" className={fieldClass} /></label><label className={labelClass}>Rooms *<input required name="roomCount" type="number" min="1" max="20" defaultValue="1" className={fieldClass} /></label><label className={`${labelClass} sm:col-span-2`}>Room preference<input name="roomPreference" defaultValue={selectedListing.room || ""} className={fieldClass} /></label></div>}
    {requestType === 'LOUNGE' && <div className="mt-5 grid gap-4 sm:grid-cols-2"><label className={labelClass}>Lounge name or “not selected” *<input required name="loungeName" defaultValue={selectedListing.name || ""} className={fieldClass} /></label><label className={labelClass}>Airport or city *<input required name="airport" defaultValue={selectedListing.airport || ""} className={fieldClass} /></label><label className={labelClass}>Visit date *<input required name="reservationDate" type="date" min={today} className={fieldClass} /></label><label className={labelClass}>Preferred time *<input required name="preferredTime" type="time" className={fieldClass} /></label><label className={labelClass}>Guests *<input required name="guestCount" type="number" min="1" max="30" defaultValue="1" className={fieldClass} /></label><label className={labelClass}>Visit type *<select name="reservationType" className={fieldClass}><option>Departure</option><option>Arrival</option><option>Transit</option></select></label></div>}
    {requestType === 'CONSULTATION' && <div className="mt-5 grid gap-4 sm:grid-cols-2"><label className={labelClass}>Consultation topic<select name="consultationType" defaultValue={selectedListing.topic || "STUDY"} className={fieldClass}><option value="VISA">Visa</option><option value="IMMIGRATION">Immigration</option><option value="STUDY">Study</option><option value="WORK">Work</option><option value="TRAVEL">Travel</option><option value="ROUTE">Route planning</option><option value="GENERAL">General</option></select></label><label className={labelClass}>Preferred date *<input required name="preferredDate" type="date" min={today} className={fieldClass} /></label><label className={labelClass}>Preferred time *<input required name="preferredTime" type="time" className={fieldClass} /></label><label className={labelClass}>Meeting type<select name="mode" className={fieldClass}><option value="VIRTUAL">Virtual</option><option value="IN_PERSON">In person</option></select></label></div>}
    <label className={`${labelClass} mt-5`}>{requestType === 'CONSULTATION' ? 'What would you like to discuss? *' : 'Special requests or details'}<textarea name="description" defaultValue={selectedListing.listing ? `I would like advice about: ${selectedListing.listing}` : ""} required={requestType === 'CONSULTATION'} rows="3" className={fieldClass} placeholder="Share any useful details for your advisor." /></label><button disabled={busy} className="flash-cta mt-5 w-full rounded-full px-6 py-4 text-sm font-extrabold text-navy disabled:opacity-60">{busy ? 'Sending request...' : 'Send request to SwiftLux'} <span className="ml-2">↗</span></button><p role={feedback.error ? 'alert' : 'status'} aria-live="polite" className={`mt-3 min-h-5 text-xs ${feedback.error ? 'text-red-700' : 'text-emerald-800'}`}>{feedback.text}</p></form></div></section>;
}

function EnquiryForm({ bookingPlan }) {
  const [status, setStatus] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const nameParts = String(values.get('name') || '').trim().split(/\s+/);
    const firstName = nameParts.shift() || '';
    const lastName = nameParts.join(' ') || firstName;
    setSubmitting(true);
    setStatus('');
    try {
      const plan = String(values.get('message') || '').trim();
      const datedPlan = [bookingPlan?.destination && `Destination: ${bookingPlan.destination}`, bookingPlan?.departure && `Preferred departure: ${bookingPlan.departure}`, bookingPlan?.returnDate && `Preferred return: ${bookingPlan.returnDate}`, plan].filter(Boolean).join('\n');
      const result = await apiRequest('/enquiries', {
        method: 'POST',
        auth: false,
        body: { firstName, lastName, email: values.get('email'), phone: String(values.get('phone') || '').trim() || undefined, category: values.get('category'), subject: `Website enquiry - ${values.get('category')}`, message: datedPlan },
      });
      form.reset();
      setStatus(`Thanks! We received your enquiry${result.data?.reference ? ` (reference ${result.data.reference})` : ''}. Our team will follow up.${result.data?.emailSent === false ? ' We could not send a confirmation email, so please save this reference.' : ''}`);
    } catch (error) {
      setStatus(error.message || 'We could not send your enquiry. Please try again later.');
    } finally {
      setSubmitting(false);
    }
  }

  return <section id="contact" data-reveal className="bg-navy px-5 py-20 text-white lg:px-10 lg:py-28"><div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[.8fr_1.2fr]"><div className="flex flex-col justify-center"><p className="text-[10px] font-bold uppercase tracking-[.24em] text-gold">Let's plan your next step</p><h2 className="display mt-4 text-4xl font-semibold leading-tight tracking-[-.04em] sm:text-6xl">Tell us where you want to go.</h2><p className="mt-5 max-w-md text-sm leading-7 text-white/70">Share your plans with us and a SwiftLux advisor will get back to you to discuss how we can help.</p><div className="mt-8 space-y-3 text-sm text-white/85"><p><span className="mr-3 text-gold">✓</span>No customer account needed</p><p><span className="mr-3 text-gold">✓</span>Personal response from our team</p><p><span className="mr-3 text-gold">✓</span>Your details stay with your enquiry</p></div></div><form onSubmit={handleSubmit} className="rounded-3xl bg-white p-6 text-navy shadow-2xl sm:p-9"><h3 className="display text-2xl font-bold">Send an enquiry</h3><p className="mt-2 text-sm text-navy/55">All fields marked with * are required.</p>{bookingPlan?.destination && <div className="mt-5 rounded-xl bg-paper p-4 text-xs text-navy"><p className="font-bold">Your trip preferences</p><p className="mt-1 text-navy/65">{bookingPlan.destination}{bookingPlan.departure ? ` · Depart ${bookingPlan.departure}` : ''}{bookingPlan.returnDate ? ` · Return ${bookingPlan.returnDate}` : ''}</p></div>}<div className="mt-6 grid gap-4 sm:grid-cols-2"><label className="text-xs font-bold">Full name *<input required name="name" autoComplete="name" className="mt-2 w-full rounded-xl border border-navy/15 px-4 py-3 text-sm font-normal outline-none transition placeholder:text-navy/35 focus:border-gold focus:ring-2 focus:ring-gold/20" placeholder="Your name" /></label><label className="text-xs font-bold">Email address *<input required type="email" name="email" autoComplete="email" className="mt-2 w-full rounded-xl border border-navy/15 px-4 py-3 text-sm font-normal outline-none transition placeholder:text-navy/35 focus:border-gold focus:ring-2 focus:ring-gold/20" placeholder="you@example.com" /></label></div><label className="mt-4 block text-xs font-bold">Phone number <span className="font-normal text-navy/50">(optional)</span><input type="tel" name="phone" autoComplete="tel" className="mt-2 w-full rounded-xl border border-navy/15 px-4 py-3 text-sm font-normal outline-none transition placeholder:text-navy/35 focus:border-gold focus:ring-2 focus:ring-gold/20" placeholder="+234" /></label><label className="mt-4 block text-xs font-bold">I need help with *<select required name="category" defaultValue="" className="mt-2 w-full rounded-xl border border-navy/15 bg-white px-4 py-3 text-sm font-normal outline-none focus:border-gold focus:ring-2 focus:ring-gold/20"><option value="" disabled>Select a service</option><option value="GENERAL">General enquiry</option><option value="VISA">Visa guidance</option><option value="IMMIGRATION">Immigration guidance</option><option value="FLIGHT">Flight assistance</option><option value="HOTEL">Hotel request</option><option value="STUDY">Study pathway</option><option value="WORK">Work pathway</option><option value="HOLIDAY">Holiday planning</option></select></label><label className="mt-4 block text-xs font-bold">Tell us about your plans *<textarea required name="message" rows="4" className="mt-2 w-full resize-y rounded-xl border border-navy/15 px-4 py-3 text-sm font-normal outline-none placeholder:text-navy/35 focus:border-gold focus:ring-2 focus:ring-gold/20" placeholder="Where would you like to go? What support do you need?" /></label><button disabled={submitting} className="flash-cta mt-5 w-full rounded-full px-6 py-4 text-sm font-extrabold text-navy disabled:cursor-wait disabled:opacity-70" type="submit">{submitting ? 'Sending your enquiry...' : 'Send my enquiry'} <span className="ml-2">↗</span></button><p className="mt-3 min-h-5 text-xs text-navy/65" role="status" aria-live="polite">{status}</p><p className="mt-2 text-[10px] leading-5 text-navy/45">Flight and hotel requests are checked with an advisor. This form does not create a confirmed booking.</p></form></div></section>;
}

function Footer() {
  const [settings, setSettings] = useState({});
  useEffect(() => { apiRequest('/settings', { auth: false }).then((result) => setSettings(Object.fromEntries((result.data || []).map((item) => [item.key, item.value])))).catch(() => {}); }, []);
  const contact = settings.contact && typeof settings.contact === 'object' ? settings.contact : {};
  const email = contact.email || settings.contact_email || settings['contact.email'];
  const phone = contact.phone || settings.contact_phone || settings['contact.phone'];
  return <footer className="bg-[#041326] px-5 py-10 text-white lg:px-10"><div className="mx-auto max-w-7xl"><div className="flex flex-col justify-between gap-6 border-b border-white/15 pb-7 sm:flex-row sm:items-center"><div><Brand /><p className="mt-3 text-xs text-white/55">Guiding Journeys, Creating Futures.</p>{(email || phone) && <div className="mt-3 flex flex-wrap gap-4 text-xs text-white/65">{email && <a className="hover:text-gold" href={`mailto:${email}`}>{email}</a>}{phone && <a className="hover:text-gold" href={`tel:${phone}`}>{phone}</a>}</div>}</div><a href="/#contact" className="rounded-full border border-gold/70 px-5 py-3 text-xs font-bold text-gold transition hover:bg-gold hover:text-navy">Talk to SwiftLux ↗</a></div><div className="flex flex-col justify-between gap-4 pt-5 text-[10px] text-white/45 sm:flex-row"><p>© {new Date().getFullYear()} SWIFTLUX CONSULT LTD. All rights reserved.</p><div className="flex gap-5"><a className="hover:text-white" href="/services">Services</a><a className="hover:text-white" href="/blog-posts">Travel insights</a><a className="hover:text-white" href="/promotions">Offers</a><a className="hover:text-white" href="/pages">Travel guides</a><a className="hover:text-white" href="/#about">About</a><a className="hover:text-white" href="/#contact">Contact</a></div></div></div></footer>;
}



export { Header, Hero, BookingBar, Destinations, PublicExplore, TestimonialCarousel, Services, VisaPathways, About, TravelChecklist, HowItWorks, ServiceRequestForm, CommonQuestions, EnquiryForm, Footer };
