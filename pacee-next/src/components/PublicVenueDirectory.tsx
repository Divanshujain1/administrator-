"use client";

import { useEffect, useState } from "react";
import { useLocationPreference } from "@/components/LocationProvider";
import { fetchPublicVenueDirectory, type PublicPlace } from "@/lib/publicVenueDirectory";

export default function PublicVenueDirectory() {
  const { city } = useLocationPreference();
  const [places, setPlaces] = useState<PublicPlace[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    void fetchPublicVenueDirectory(city)
      .then((list) => { if (active) setPlaces(list); })
      .catch(() => { if (active) setPlaces([]); })
      .finally(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, [city]);

  if (!ready || places.length === 0) return null;

  return (
    <section className="public-places" aria-labelledby="public-places-title">
      <h3 id="public-places-title">Places to explore {city ? `near ${city}` : "across cities"}</h3>
      <p>Public venue information from official sources. PACEE booking is not available for these places.</p>
      <div className="public-places-grid">
        {places.map((place) => (
          <a key={place.slug} className="public-place-card" href={place.sourceUrl} target="_blank" rel="noopener noreferrer">
            <span className="public-place-label">Public directory</span>
            <strong>{place.name}</strong>
            <span>{place.sports.join(" · ")}</span>
            <span>{place.address}</span>
            <span className="public-place-link">View official source ↗</span>
          </a>
        ))}
      </div>
    </section>
  );
}
