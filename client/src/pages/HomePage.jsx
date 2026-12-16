import React, { useEffect, useState } from 'react';
import { Header, Hero, BookingBar, Destinations, PublicExplore, TestimonialCarousel, Services, VisaPathways, About, TravelChecklist, HowItWorks, ServiceRequestForm, CommonQuestions, EnquiryForm, Footer } from '../components/PublicSite.jsx';

function HomePage() {
  const [bookingPlan, setBookingPlan] = useState(null);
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
  }, []);
  return <div className="bg-paper text-navy antialiased"><Header /><main><Hero /><BookingBar onPlan={setBookingPlan} /><Services /><Destinations /><PublicExplore /><TestimonialCarousel /><VisaPathways /><About /><TravelChecklist /><HowItWorks /><ServiceRequestForm /><CommonQuestions /><EnquiryForm bookingPlan={bookingPlan} /></main><Footer /></div>;
}


export default HomePage;
