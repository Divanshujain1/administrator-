"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Reveal from "@/components/Reveal";
import { fetchHomeVenues } from "@/lib/homeListings";
import { venueSportLabel, type Venue } from "@/lib/venues";

const THUMB_FALLBACKS = [
  "linear-gradient(135deg,#111,#555)",
  "linear-gradient(135deg,#FA4402,#ff9568)",
  "linear-gradient(135deg,#173E32,#5f9d80)",
];

export default function HomeVenueList() {
  const [venues, setVenues] = useState<Venue[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const list = await fetchHomeVenues("Pune");
        if (!cancelled) setVenues(list.slice(0, 3));
      } catch {
        if (!cancelled) setVenues([]);
      } finally {
        if (!cancelled) setReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!ready) {
    return (
      <Reveal className="venue-list">
        <div className="venue-row venue-row-empty">
          <div>
            <h3>Loading venues…</h3>
            <p>Pulling places around Pune</p>
          </div>
        </div>
      </Reveal>
    );
  }

  if (!venues.length) {
    return (
      <Reveal className="venue-list">
        <div className="venue-row venue-row-empty">
          <div>
            <h3>No venues listed yet</h3>
            <p>Browse the full venues page when they’re added.</p>
          </div>
          <Link className="btn btn-primary" href="/venues">
            Browse venues
          </Link>
        </div>
      </Reveal>
    );
  }

  return (
    <Reveal className="venue-list">
      {venues.map((venue, index) => {
        const image = venue.images?.[0];
        const sports = venueSportLabel(venue);
        const price =
          venue.price != null && venue.price > 0
            ? `₹${venue.price.toLocaleString("en-IN")}/hr`
            : "See pricing";
        const meta = [
          sports,
          venue.city,
          venue.rating != null && venue.rating > 0
            ? `${venue.rating.toFixed(1)}★`
            : null,
        ]
          .filter(Boolean)
          .join(" · ");

        return (
          <Link
            key={String(venue.id)}
            className="venue-row"
            href="/venues"
            aria-label={`View ${venue.name}`}
          >
            <div
              className={`venue-thumb${image ? " has-photo" : ""}`}
              style={
                image
                  ? {
                      backgroundImage: `url(${image})`,
                      backgroundSize: "cover",
                      backgroundPosition: "center",
                    }
                  : { background: THUMB_FALLBACKS[index % THUMB_FALLBACKS.length] }
              }
            />
            <div>
              <h3>{venue.name}</h3>
              <p>{meta}</p>
            </div>
            <span className="price">{price}</span>
          </Link>
        );
      })}
    </Reveal>
  );
}
