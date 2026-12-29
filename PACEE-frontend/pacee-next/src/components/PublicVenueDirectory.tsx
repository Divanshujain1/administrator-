"use client";

import { useEffect, useState } from "react";
import { fetchPublicVenueDirectory, type PublicPlace } from "@/lib/publicVenueDirectory";

export default function PublicVenueDirectory() {
  const [places, setPlaces] = useState<PublicPlace[]>([]);
  const [ready, setReady] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    let active = true;
    void fetchPublicVenueDirectory("Pune")
      .then((list) => { if (active) setPlaces(list); })
      .catch(() => { if (active) setPlaces([]); })
      .finally(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, []);

  if (!ready || places.length === 0) return null;

  const visiblePlaces = expanded ? places : places.slice(0, 2);

  return (
    <section className="public-places" aria-labelledby="public-places-title">
      <div className="public-places-head">
        <div>
          <h3 id="public-places-title">Public sports directory</h3>
          <p>Informational Pune facilities with external source links.</p>
        </div>
        {places.length > 2 ? (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setExpanded((prev) => !prev)}
          >
            {expanded ? "Show less" : `Show all ${places.length}`}
          </button>
        ) : null}
      </div>
      <div className="public-places-grid">
        {visiblePlaces.map((place) => (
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
