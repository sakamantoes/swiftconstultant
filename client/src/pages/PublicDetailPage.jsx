import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiRequest } from '../lib/api.js';
import { Header, Footer } from '../components/PublicSite.jsx';

function PublicDetailPage({ resource }) {
  const { slug } = useParams();
  const [record, setRecord] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setRecord(null);
    setError('');
    apiRequest(`/${resource}/${encodeURIComponent(slug)}`, { auth: false })
      .then((result) => { if (active) setRecord(result.data); })
      .catch((problem) => { if (active) setError(problem.message || 'This information is unavailable.'); });
    return () => { active = false; };
  }, [resource, slug]);

  if (error) return <div className="min-h-screen bg-paper"><Header /><main className="mx-auto max-w-4xl px-5 py-24 text-center"><h1 className="display text-3xl font-bold">We could not find that page.</h1><p className="mt-3 text-sm text-navy/55">It may have been moved or is not currently published.</p><Link className="mt-6 inline-flex rounded-full bg-navy px-5 py-3 text-xs font-bold text-white" to="/">Back to SwiftLux</Link></main><Footer /></div>;
  if (!record) return <div className="min-h-screen bg-paper"><Header /><main className="mx-auto max-w-4xl px-5 py-24"><p className="text-sm text-navy/50">Loading...</p></main><Footer /></div>;

  const title = record.name || record.title || record.question || record.customerName || 'SwiftLux update';
  const coverImage = record.imageUrl || record.bannerUrl || record.featuredImageUrl || record.imageUrls?.[0];
  const description = record.description || record.content || record.answer || record.quote;
  const listFields = [
    ['Benefits', record.benefits], ['Requirements', record.requirements || record.travelRequirements],
    ['Documents to prepare', record.requiredDocuments], ['Application steps', record.processSteps],
    ['Popular cities', record.popularCities], ['Attractions', record.attractions],
    ['Facilities', record.facilities], ['Lounge services', record.services],
  ].filter(([, items]) => Array.isArray(items) && items.length);
  const bookingParams = new URLSearchParams({
    type: resource === 'hotels' ? 'HOTEL' : 'LOUNGE',
    name: record.name || '',
    location: [record.city, record.country].filter(Boolean).join(', '),
    airport: [record.airportCode, record.airportName, record.terminal].filter(Boolean).join(' '),
    room: record.roomTypes?.[0]?.name || '',
  });

  return <div className="min-h-screen bg-paper text-navy"><Header /><main>
    <section className="bg-navy px-5 py-14 text-white lg:px-10 lg:py-20">
      {coverImage && <img src={coverImage} alt={title} className="mx-auto mb-8 max-h-[28rem] w-full max-w-7xl rounded-3xl object-cover" />}
      <div className="mx-auto max-w-4xl"><p className="text-[10px] font-bold uppercase tracking-[.2em] text-gold">{resource.replaceAll('-', ' ')}</p><h1 className="display mt-3 text-4xl font-bold leading-tight sm:text-6xl">{title}</h1>{(record.excerpt || record.summary) && <p className="mt-4 max-w-3xl whitespace-pre-line text-sm leading-6 text-white/70">{record.excerpt || record.summary}</p>}</div>
    </section>
    <article className="mx-auto max-w-4xl px-5 py-12 lg:py-16">
      {description && <p className="whitespace-pre-line text-sm leading-7 text-navy/70">{description}</p>}
      {record.eligibility && <section className="mt-8 rounded-2xl bg-white p-6"><h2 className="display font-bold">Eligibility</h2><p className="mt-3 whitespace-pre-line text-sm leading-6 text-navy/65">{record.eligibility}</p></section>}
      {record.qualifications && <section className="mt-6 rounded-2xl bg-white p-6"><h2 className="display font-bold">Qualifications</h2><p className="mt-3 whitespace-pre-line text-sm leading-6 text-navy/65">{record.qualifications}</p></section>}
      {record.offerDetails && <section className="mt-6 rounded-2xl bg-white p-6"><h2 className="display font-bold">Offer details</h2><p className="mt-3 whitespace-pre-line text-sm leading-6 text-navy/65">{record.offerDetails}</p></section>}
      {record.sections?.map((section, index) => <section className="mt-6 rounded-2xl bg-white p-6" key={section.key || section.heading || index}><h2 className="display font-bold">{section.heading}</h2><p className="mt-3 whitespace-pre-line text-sm leading-6 text-navy/65">{section.body}</p></section>)}
      {listFields.map(([label, items]) => <section className="mt-6 rounded-2xl bg-white p-6" key={label}><h2 className="display font-bold">{label}</h2><ul className="mt-3 grid gap-2 sm:grid-cols-2">{items.map((item, index) => <li key={typeof item === 'string' ? item : index} className="rounded-lg bg-paper px-3 py-2 text-xs text-navy/70">{typeof item === 'string' ? item : item.name || item.title || Object.values(item).join(' | ')}</li>)}</ul></section>)}
      {record.roomTypes?.length > 0 && <section className="mt-6 rounded-2xl bg-white p-6"><h2 className="display font-bold">Room types</h2><div className="mt-3 grid gap-3 sm:grid-cols-2">{record.roomTypes.map((room, index) => <div className="rounded-xl bg-paper p-4" key={room.name || index}><h3 className="text-sm font-bold">{room.name}</h3>{room.description && <p className="mt-2 text-xs leading-5 text-navy/60">{room.description}</p>}{room.amenities?.length > 0 && <p className="mt-2 text-[10px] text-navy/50">{room.amenities.join(' | ')}</p>}</div>)}</div></section>}
      {record.imageUrls?.length > 1 && <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">{record.imageUrls.slice(1).map((url) => <img key={url} src={url} alt={title} loading="lazy" className="h-36 w-full rounded-xl object-cover" />)}</div>}
      {record.deadline && <p className="mt-5 text-xs font-semibold">Deadline: {new Date(record.deadline).toLocaleDateString()}</p>}
      {record.startsAt && <p className="mt-5 text-xs font-semibold">Offer starts: {new Date(record.startsAt).toLocaleDateString()}{record.endsAt ? ` | Ends: ${new Date(record.endsAt).toLocaleDateString()}` : ''}</p>}
      {record.applicationInstructions && <section className="mt-6 rounded-2xl bg-white p-6"><h2 className="display font-bold">How to apply</h2><p className="mt-3 whitespace-pre-line text-sm leading-6 text-navy/65">{record.applicationInstructions}</p></section>}
      {record.termsAndConditions && <section className="mt-6 rounded-2xl bg-white p-6"><h2 className="display font-bold">Terms and conditions</h2><p className="mt-3 whitespace-pre-line text-sm leading-6 text-navy/65">{record.termsAndConditions}</p></section>}
      {record.externalUrl && <a href={record.externalUrl} target="_blank" rel="noreferrer" className="mt-7 inline-flex rounded-full border border-navy/15 px-6 py-3 text-xs font-bold text-navy">Visit application site</a>}
      {['hotels', 'lounges'].includes(resource) && <Link to={`/book?${bookingParams.toString()}`} className="flash-cta mt-7 inline-flex rounded-full px-6 py-3 text-xs font-bold text-navy">Request this booking</Link>}
      <Link to={`/${resource}`} className="mt-7 ml-3 inline-flex rounded-full border border-navy/15 px-6 py-3 text-xs font-bold text-navy">Back to {resource.replaceAll('-', ' ')}</Link>
    </article>
  </main><Footer /></div>;
}

export default PublicDetailPage;
