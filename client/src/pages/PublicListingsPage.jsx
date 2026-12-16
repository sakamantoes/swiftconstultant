import React from "react";
import { Header, PublicExplore, Footer } from "../components/PublicSite.jsx";

function PublicListingsPage({ initialId }) {
  return (
    <div className="min-h-screen bg-paper text-navy">
      <Header />
      <main>
        <PublicExplore initialId={initialId} standalone />
      </main>
      <Footer />
    </div>
  );
}

export default PublicListingsPage;
