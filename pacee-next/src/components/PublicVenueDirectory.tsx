"use client";

import { useEffect, useRef, useState } from "react";
import { fetchPublicVenueDirectory, type PublicPlace } from "@/lib/publicVenueDirectory";

export default function PublicVenueDirectory() {
  const [places, setPlaces] = useState<PublicPlace[]>([]);
  const [ready, setReady] = useState(false);
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    void fetchPublicVenueDirectory("Pune")
      .then((list) => { if (active) setPlaces(list); })
      .catch(() => { if (active) setPlaces([]); })
      .finally(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, []);

  if (!ready || places.length === 0) return null;

  function scrollByDir(direction: -1 | 1) {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * 300, behavior: "smooth" });
  }

  return (
    <section className="public-places" aria-labelledby="public-places-title">
      <div className="public-places-head">
        <div>
          <h3 id="public-places-title">Public sports directory</h3>
          <p>Informational Pune facilities ({places.length}) with external source links.</p>
        </div>
        <div className="public-places-controls" aria-label="Scroll directory">
          <button
            type="button"
            className="public-scroll-btn"
            aria-label="Scroll left"
            onClick={() => scrollByDir(-1)}
          >
            ←
          </button>
          <button
            type="button"
            className="public-scroll-btn"
            aria-label="Scroll right"
            onClick={() => scrollByDir(1)}
          >
            →
          </button>
        </div>
      </div>
      <div ref={trackRef} className="public-places-track">
        {places.map((place) => (
          <a key={place.slug} className="public-place-card" href={place.sourceUrl} target="_blank" rel="noopener noreferrer">
            <div className="public-place-top">
              <span className="public-place-label">Directory</span>
              <span className="public-place-link">View source ↗</span>
            </div>
            <strong>{place.name}</strong>
            <span className="public-place-meta">{place.sports.join(" · ")}</span>
            <span className="public-place-address">{place.address}</span>
          </a>
        ))}
      </div>
    </section>
  );
}
