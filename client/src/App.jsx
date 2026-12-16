import React from "react";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import ChatWidget from "./components/ChatWidget.jsx";
import AdminPortal, { StaffLogin } from "./pages/AdminPortal.jsx";
import CustomerPortal from "./pages/CustomerPortal.jsx";
import HomePage from "./pages/HomePage.jsx";
import BookingPage from "./pages/BookingPage.jsx";
import ServicesDashboard from "./pages/ServicesDashboard.jsx";
import PublicDetailPage from "./pages/PublicDetailPage.jsx";
import PublicListingsPage from "./pages/PublicListingsPage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";
import StaffRegisterPage from "./pages/StaffRegisterPage.jsx";

function PublicChatWidget() {
  const location = useLocation();
  return location.pathname.startsWith("/admin") ? null : <ChatWidget />;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/staff/register" element={<StaffRegisterPage />} />
        <Route path="/" element={<HomePage />} />
        <Route path="/book" element={<BookingPage />} />
        <Route path="/destinations" element={<PublicListingsPage initialId="destinations" />} />
        <Route path="/destinations/:slug" element={<PublicDetailPage resource="destinations" />} />
        <Route
          path="/hotels"
          element={<PublicListingsPage initialId="hotels" />}
        />
        <Route path="/hotels/:slug" element={<PublicDetailPage resource="hotels" />} />
        <Route
          path="/lounges"
          element={<PublicListingsPage initialId="lounges" />}
        />
        <Route path="/lounges/:slug" element={<PublicDetailPage resource="lounges" />} />
        <Route
          path="/opportunities"
          element={<PublicListingsPage initialId="opportunities" />}
        />
        <Route path="/opportunities/:slug" element={<PublicDetailPage resource="opportunities" />} />
        <Route path="/promotions" element={<PublicListingsPage initialId="promotions" />} />
        <Route path="/promotions/:slug" element={<PublicDetailPage resource="promotions" />} />
        <Route path="/blog-posts" element={<PublicListingsPage initialId="blog-posts" />} />
        <Route path="/blog-posts/:slug" element={<PublicDetailPage resource="blog-posts" />} />
        <Route path="/pages" element={<PublicListingsPage initialId="pages" />} />
        <Route path="/pages/:slug" element={<PublicDetailPage resource="pages" />} />
        <Route path="/services" element={<ServicesDashboard />} />
        <Route
          path="/services/:slug"
          element={<PublicDetailPage resource="services" />}
        />
        <Route
          path="/guide/:slug"
          element={<PublicDetailPage resource="pages" />}
        />
        <Route path="/account/*" element={<CustomerPortal />} />
        <Route path="/admin/login" element={<StaffLogin />} />
        <Route path="/admin/*" element={<AdminPortal />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      <PublicChatWidget />
    </BrowserRouter>
  );
}
