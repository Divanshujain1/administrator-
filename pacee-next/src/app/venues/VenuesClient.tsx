
"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import LocationControl from "@/components/LocationControl";
import PublicVenueDirectory from "@/components/PublicVenueDirectory";
import FilterDropdown from "@/components/FilterDropdown";
import { useLocationPreference } from "@/components/LocationProvider";
import Reveal from "@/components/Reveal";
import { formatDistanceKm } from "@/lib/location";
import {
  fetchVenues,
  venueSportLabel,
  type Venue,
  type VenuePriceRange,
  type VenueTypeFilter,
} from "@/lib/venues";
import styles from "./VenuesClient.module.css";

const SPORT_FILTERS = [
  { label: "All sports", value: "" },
  { label: "Football", value: "Football" },
  { label: "Badminton", value: "Badminton" },
  { label: "Cricket", value: "Cricket" },
  { label: "Pickleball", value: "Pickleball" },
  { label: "Basketball", value: "Basketball" },
];

const RADIUS_OPTIONS = [
  { label: "Any distance", value: "" },
  { label: "Within 5 km", value: "5" },
  { label: "Within 15 km", value: "15" },
  { label: "Within 30 km", value: "30" },
];

const PRICE_OPTIONS = [
  { label: "Any price", value: "" },
  { label: "Budget · up to ₹600", value: "budget" },
  { label: "Mid tier · includes budget", value: "mid" },
  { label: "Premium · over ₹1,000", value: "premium" },
];

const TYPE_OPTIONS = [
  { label: "Any venue type", value: "" },
  { label: "Indoor", value: "indoor" },
  { label: "Outdoor", value: "outdoor" },
];

const RATING_OPTIONS = [
  { label: "Any rating", value: "" },
  { label: "4★ and up", value: "4" },
  { label: "4.5★ and up", value: "4.5" },
];

function formatPrice(price: number | null | undefined): string | null {
  if (price == null || !Number.isFinite(price)) return null;
  return `₹${price.toLocaleString("en-IN")}/hr`;
}

export default function VenuesClient() {
  const { city, coords } = useLocationPreference();
  const [sport, setSport] = useState("");
  const [radius, setRadius] = useState("");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [priceRange, setPriceRange] = useState<VenuePriceRange | "">("");
  const [venueType, setVenueType] = useState<VenueTypeFilter | "">("");
  const [minRating, setMinRating] = useState("");
  const [venues, setVenues] = useState<Venue[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [verifiedLive, setVerifiedLive] = useState(false);
  const requestId = useRef(0);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  const loadVenues = useCallback(async () => {
    const currentRequestId = ++requestId.current;
    setLoading(true);
    setError("");

    try {
      const list = await fetchVenues({
        city: coords ? undefined : city,
        sport: sport || undefined,
        search: debouncedSearch || undefined,
        priceRange: priceRange || undefined,
        venueType: venueType || undefined,
        minRating: minRating ? Number(minRating) : undefined,
        lat: coords?.lat,
        lng: coords?.lng,
        radius: coords && radius ? Number(radius) : undefined,
      });

      if (currentRequestId !== requestId.current) return;
      setVenues(list);
      setVerifiedLive(true);
    } catch (err) {
      if (currentRequestId !== requestId.current) return;
      setVenues([]);
      setVerifiedLive(false);
      setError(
        err instanceof Error ? err.message : "Failed to load venues."
      );
    } finally {
      if (currentRequestId === requestId.current) setLoading(false);
    }
  }, [city, coords, sport, radius, debouncedSearch, priceRange, venueType, minRating]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Start the asynchronous venue fetch when its filters change.
    void loadVenues();
    return () => {
      requestId.current += 1;
    };
  }, [loadVenues]);

  return (
    <main className="venues-live-page">
      <section className="page-hero">
        <div className="container">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              flexWrap: "wrap",
              marginBottom: 18,
            }}
          >
            <div className="eyebrow">Venues on PACEE</div>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "9px 16px",
                borderRadius: 999,
                background: "#fff0cc",
                border: "1px solid #e8bd68",
                color: "#805000",
                fontSize: 12,
                fontWeight: 900,
                letterSpacing: "0.09em",
                textTransform: "uppercase",
                boxShadow: "0 4px 14px rgba(138, 87, 0, 0.16)",
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  width: 9,
                  height: 9,
                  borderRadius: "50%",
                  background: "#d89520",
                  boxShadow: "0 0 0 3px rgba(216, 149, 32, 0.18)",
                }}
              />
              Coming Soon
            </span>
          </div>
          <h1>Find a place to play.</h1>

          <p className="subhead">
            Live venue list from PACEE — filter by city, sport, or your GPS
            when you allow it.
          </p>

          <div className={styles.pageTools}>
            <div className={styles.locationControl}>
              <LocationControl className={styles.locationControlInner} />
            </div>

            <div className={styles.filterField}>
              <span className={styles.filterLabel}>Sport</span>
              <FilterDropdown
                label="Sport"
                value={sport}
                options={SPORT_FILTERS}
                onChange={setSport}
                flipOnOverflow
              />
            </div>

            <label className={`${styles.filterField} ${styles.searchField}`}>
              <span className={styles.filterLabel}>Search venues</span>
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Name, address, or city"
                aria-label="Search venues by name, address, or city"
              />
            </label>

            <div className={styles.filterField}>
              <span className={styles.filterLabel}>Price</span>
              <FilterDropdown label="Price range" value={priceRange} options={PRICE_OPTIONS} onChange={(value) => setPriceRange(value as VenuePriceRange | "")} flipOnOverflow />
            </div>

            <div className={styles.filterField}>
              <span className={styles.filterLabel}>Venue type</span>
              <FilterDropdown label="Venue type" value={venueType} options={TYPE_OPTIONS} onChange={(value) => setVenueType(value as VenueTypeFilter | "")} flipOnOverflow />
            </div>

            <div className={styles.filterField}>
              <span className={styles.filterLabel}>Rating</span>
              <FilterDropdown label="Minimum rating" value={minRating} options={RATING_OPTIONS} onChange={setMinRating} flipOnOverflow />
            </div>

            <div className={styles.filterField}>
              <span className={styles.filterLabel}>Radius</span>
              <FilterDropdown
                label="Radius"
                value={radius}
                options={RADIUS_OPTIONS}
                disabled={!coords}
                onChange={setRadius}
                flipOnOverflow
              />
            </div>
          </div>

          <p className="events-count" aria-live="polite">
            {verifiedLive ? (
              <>
                Live venues
                {coords ? " · nearby first" : ` · ${city}`}
                {coords && radius ? ` · within ${radius} km` : ""}
              </>
            ) : loading ? (
              "Loading venues…"
            ) : (
              "Venues unavailable"
            )}
          </p>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 20 }}>
        <div className="container">
          {loading ? (
            <div className="listing-grid" aria-busy="true">
              {Array.from({ length: 6 }).map((_, index) => (
                <article
                  key={index}
                  className="listing-card"
                  aria-hidden="true"
                >
                  <div
                    className="visual"
                    style={{ background: "#e8e6df", minHeight: 180 }}
                  />
                  <div className="body">
                    <div
                      style={{
                        height: 24,
                        width: "70%",
                        background: "#e8e6df",
                        borderRadius: 6,
                      }}
                    />
                    <div
                      style={{
                        height: 16,
                        width: "50%",
                        background: "#e8e6df",
                        borderRadius: 6,
                        marginTop: 12,
                      }}
                    />
                  </div>
                </article>
              ))}
            </div>
          ) : error ? (
            <div className="empty-state events-empty" role="alert">
              <h3>Unable to load venues</h3>
              <p>{error}</p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => void loadVenues()}
              >
                Retry
              </button>
            </div>
          ) : venues.length === 0 ? (
            <div className="empty-state events-empty">
              <h3>No PACEE bookable venues found</h3>
              <p>
                Nothing matched {coords ? "your GPS search" : `“${city}”`}
                {sport ? ` for ${sport}` : ""}. Try another city, clear GPS,
                widen radius, or change your search and filters. Public places to explore are listed below.
              </p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => void loadVenues()}
              >
                Retry
              </button>
            </div>
          ) : (
            <div className="listing-grid">
              {venues.map((venue) => {
                const distanceLabel = formatDistanceKm(venue.distance);
                const priceLabel = formatPrice(venue.price);
                const image = venue.images?.[0];

                return (
                  <Reveal
                    as="article"
                    className="listing-card"
                    key={venue.id}
                  >
                    <Link className={styles.cardLink} href={`/venues/${encodeURIComponent(String(venue.id))}`}>
                      <div
                        className="visual"
                        style={{
                          position: "relative",
                          ...(image
                            ? {
                                backgroundImage: `url(${image})`,
                                backgroundSize: "cover",
                                backgroundPosition: "center",
                              }
                            : { background: "#171715" }),
                        }}
                      >
                        <span className="visual-tag">
                          {venueSportLabel(venue).toUpperCase()}
                        </span>

                        {venue.name.startsWith("PACEE Demo ") ? <span
                          style={{
                            position: "absolute",
                            top: 12,
                            right: 12,
                            zIndex: 2,
                            padding: "7px 11px",
                            borderRadius: 999,
                            background: "#fff0cc",
                            border: "1px solid #e8bd68",
                            color: "#805000",
                            fontSize: 10,
                            fontWeight: 900,
                            letterSpacing: "0.08em",
                            boxShadow: "0 3px 10px rgba(0, 0, 0, 0.18)",
                          }}
                        >
                          DEMO
                        </span> : null}

                        {distanceLabel ? (
                          <span className="events-status-chip">
                            {distanceLabel}
                          </span>
                        ) : null}
                      </div>

                      <div className="body">
                        <h3>{venue.name}</h3>

                        <div className="info">
                          {venue.address}
                          {venue.city ? ` · ${venue.city}` : ""}
                        </div>

                        <div className="bottom">
                          <span>
                            <b>
                              {venue.rating != null && venue.rating > 0
                                ? `${venue.rating}★`
                                : "New"}
                            </b>
                            <br />
                            <small>
                              {priceLabel ?? "Price on request"}
                              {venue.availableSlots != null
                                ? ` · ~${venue.availableSlots} open hours today`
                                : ""}
                            </small>
                          </span>
                          <span className={styles.cardAction}>View venue →</span>
                        </div>
                      </div>
                    </Link>
                  </Reveal>
                );
              })}
            </div>
          )}
        </div>
      </section>
      <section className="section"><div className="container"><PublicVenueDirectory /></div></section>
    </main>
  );
}
