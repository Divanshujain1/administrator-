"use client";

import { useEffect } from "react";

export default function VenuesRedirectPage() {
  useEffect(() => {
    window.location.replace("/communities#venues");
  }, []);

  return (
    <main>
      <section className="page-hero">
        <div className="container">
          <p>
            <a href="/communities#venues">Open PACEE Community & Venues</a>
          </p>
        </div>
      </section>
    </main>
  );
}
