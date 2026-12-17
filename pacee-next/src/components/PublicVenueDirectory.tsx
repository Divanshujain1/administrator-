"use client";

import { useEffect, useState } from "react";
import { fetchPublicVenueDirectory, type PublicPlace } from "@/lib/publicVenueDirectory";

export default function PublicVenueDirectory() {
  const [places, setPlaces] = useState<PublicPlace[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    void fetchPublicVenueDirectory("Pune")
      .then((list) => { if (active) setPlaces(list); })
      .catch(() => { if (active) setPlaces([]); })
      .finally(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, []);

  if (!ready || places.length === 0) return null;

  return (
    <section className="public-places" aria-labelledby="public-places-title">
      <h3 id="public-places-title">Public sports facilities in Pune</h3>
      <p>Publicly listed Pune facilities with links to their sources. These directory entries are informational; PACEE booking is not available for them.</p>
      <div className="public-places-grid">
        {places.map((place) => (
          <a key={place.slug} className="public-place-card" href={place.sourceUrl} target="_blank" rel="noopener noreferrer">
            <span className="public-place-label">Public directory</span>
            <strong>{place.name}</strong>
            <span>{place.sports.join(" · ")}</span>
            <span>{place.address}</span>
            <span>
              Source checked{" "}
              {new Date(`${place.verifiedOn}T00:00:00`).toLocaleDateString(
                "en-IN",
                { day: "numeric", month: "short", year: "numeric" },
              )}
            </span>
            <span className="public-place-link">View source ↗</span>
          </a>
        ))}
      </div>
    </section>
  );
}
