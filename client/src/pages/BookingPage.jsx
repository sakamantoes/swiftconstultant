import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { Header, ServiceRequestForm, Footer } from '../components/PublicSite.jsx';

function BookingPage() {
  const [params] = useSearchParams();
  const availableTypes = new Set(['FLIGHT', 'HOTEL', 'LOUNGE', 'CONSULTATION']);
  const requestedType = params.get('type') || 'FLIGHT';
  const initialType = availableTypes.has(requestedType) ? requestedType : 'FLIGHT';
  const selectedListing = {
    name: params.get('name') || '',
    location: params.get('location') || '',
    room: params.get('room') || '',
    airport: params.get('airport') || '',
    topic: params.get('topic') || 'STUDY',
    listing: params.get('listing') || '',
  };
  return <div className="min-h-screen bg-paper text-navy"><Header /><main>
    <section className="bg-navy px-5 py-12 text-white lg:px-10"><div className="mx-auto max-w-7xl"><p className="text-[10px] font-bold uppercase tracking-[.2em] text-gold">SwiftLux booking desk</p><h1 className="display mt-3 text-3xl font-bold sm:text-5xl">Send your request</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-white/70">Your selected listing is prefilled below. An advisor will confirm availability and next steps with you. Submitting this form does not confirm a supplier booking.</p></div></section>
    <ServiceRequestForm key={`${initialType}-${selectedListing.name}-${selectedListing.listing}`} initialType={initialType} selectedListing={selectedListing} standalone />
  </main><Footer /></div>;
}


export default BookingPage;
