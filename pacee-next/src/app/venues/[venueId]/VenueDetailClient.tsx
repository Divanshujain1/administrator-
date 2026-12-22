"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import FilterBar from "@/components/FilterBar";
import {
  fetchVenue,
  fetchVenueSlots,
  VENUE_BOOKING_SELECTION_KEY,
  type VenueBookingSelection,
  type VenueDetail,
  type VenueSlot,
} from "@/lib/venues";
import { getSportImage } from "@/lib/sportImages";
import styles from "./VenueDetailClient.module.css";

function todayInIndia() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function isValidBookingDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value && value >= todayInIndia();
}

function formatPrice(price: number | null | undefined) {
  if (price == null || !Number.isFinite(price)) return "Price on request";
  return `₹${price.toLocaleString("en-IN")}`;
}

function formatTime(value: string) {
  return value.slice(0, 5);
}

type VenueDetailClientProps = { venueId: string };

export default function VenueDetailClient({ venueId }: VenueDetailClientProps) {
  const [venue, setVenue] = useState<VenueDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sportId, setSportId] = useState("");
  const [date, setDate] = useState(todayInIndia);
  const [slots, setSlots] = useState<VenueSlot[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsError, setSlotsError] = useState("");
  const [selectedSlot, setSelectedSlot] = useState<VenueSlot | null>(null);
  const [selectionStored, setSelectionStored] = useState(false);
  const [slotRefreshVersion, setSlotRefreshVersion] = useState(0);
  const slotRequestId = useRef(0);
  const venueRequestId = useRef(0);

  const loadVenue = useCallback(async () => {
    const currentRequestId = ++venueRequestId.current;
    setLoading(true);
    setError("");
    try {
      const data = await fetchVenue(venueId);
      if (currentRequestId !== venueRequestId.current) return;
      setVenue(data);
      setSlots([]);
      setSlotsError("");
      setSlotsLoading(data.sports.length > 0);
      setSlotRefreshVersion((version) => version + 1);
      setSportId((current) =>
        data.sports.some((sport) => String(sport.id) === current)
          ? current
          : data.sports[0]
            ? String(data.sports[0].id)
            : "",
      );
    } catch (err) {
      if (currentRequestId !== venueRequestId.current) return;
      setVenue(null);
      setSlotsLoading(false);
      setError(err instanceof Error ? err.message : "Could not load this venue.");
    } finally {
      if (currentRequestId === venueRequestId.current) setLoading(false);
    }
  }, [venueId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Load the selected venue when its route parameter changes.
    void loadVenue();
    return () => {
      venueRequestId.current += 1;
      slotRequestId.current += 1;
    };
  }, [loadVenue]);

  const clearSelection = useCallback(() => {
    setSelectedSlot(null);
    setSelectionStored(false);
    try {
      window.sessionStorage.removeItem(VENUE_BOOKING_SELECTION_KEY);
    } catch {
      // Selection still works in memory if browser storage is unavailable.
    }
  }, []);

  useEffect(() => {
    const parsedSportId = Number(sportId);
    if (!venue || !Number.isSafeInteger(parsedSportId) || parsedSportId < 1 || !isValidBookingDate(date)) {
      return;
    }

    let active = true;
    const currentRequestId = ++slotRequestId.current;

    void fetchVenueSlots(venueId, parsedSportId, date)
      .then((result) => {
        if (active && currentRequestId === slotRequestId.current) setSlots(result);
      })
      .catch((err: unknown) => {
        if (!active || currentRequestId !== slotRequestId.current) return;
        setSlotsError(err instanceof Error ? err.message : "Could not load available slots.");
      })
      .finally(() => {
        if (active && currentRequestId === slotRequestId.current) setSlotsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [venue, venueId, sportId, date, slotRefreshVersion]);

  function chooseSlot(slot: VenueSlot) {
    if (!slot.available || !venue || !sportId) return;
    setSelectedSlot(slot);
    const selectedSport = venue.sports.find((sport) => String(sport.id) === sportId);
    try {
      const selection: VenueBookingSelection = {
        venueId,
        venueName: venue.name,
        sportId: Number(sportId),
        sportName: selectedSport?.name ?? "",
        bookingDate: date,
        startTime: slot.startTime,
        endTime: slot.endTime,
        price: slot.price,
      };
      window.sessionStorage.setItem(VENUE_BOOKING_SELECTION_KEY, JSON.stringify(selection));
      setSelectionStored(true);
    } catch {
      // Keep the selection available in the current page if storage is blocked.
      setSelectionStored(false);
    }
  }

  function changeSport(nextSportId: string) {
    clearSelection();
    setSlots([]);
    setSlotsError("");
    setSlotsLoading(Boolean(nextSportId) && isValidBookingDate(date));
    setSportId(nextSportId);
  }

  function changeDate(nextDate: string) {
    clearSelection();
    setSlots([]);
    setSlotsError("");
    setSlotsLoading(Boolean(sportId) && isValidBookingDate(nextDate));
    setDate(nextDate);
  }

  if (loading) {
    return <main className={styles.page}><div className="container"><p role="status">Loading venue…</p></div></main>;
  }

  if (!venue) {
    return (
      <main className={styles.page}>
        <div className="container">
          <Link className={styles.backLink} href="/venues">← Back to venues</Link>
          <section className={styles.stateCard} role="alert">
            <h1>Venue unavailable</h1>
            <p>{error || "This venue could not be found."}</p>
            <button type="button" className="btn btn-primary" onClick={() => void loadVenue()}>Try again</button>
          </section>
        </div>
      </main>
    );
  }

  const selectedSport = venue.sports.find((sport) => String(sport.id) === sportId);
  const heroImage =
    venue.images?.[0] ||
    getSportImage(selectedSport?.name || venue.sports[0]?.name, venue.name);

  return (
    <main className={styles.page}>
      <div className="container">
        <Link className={styles.backLink} href="/venues">← Back to venues</Link>

        <section className={styles.hero}>
          {heroImage ? (
            // Venue images are backend-provided URLs and may come from the configured image host.
            // eslint-disable-next-line @next/next/no-img-element
            <img className={styles.heroImage} src={heroImage} alt={venue.name} />
          ) : <div className={styles.heroImageFallback} aria-hidden="true" />}
          <div className={styles.heroContent}>
            <div className="eyebrow">{venue.venueType || "Sports venue"}</div>
            <h1>{venue.name}</h1>
            <p>{venue.address}{venue.city ? ` · ${venue.city}` : ""}</p>
            <div className={styles.rating}>
              <strong className="score-mono">
                {venue.averageFeedback > 0 ? `${venue.averageFeedback} / 5` : "New"}
              </strong>
              <span>{venue.totalFeedback} {venue.totalFeedback === 1 ? "review" : "reviews"}</span>
            </div>
          </div>
        </section>

        <div className={styles.contentGrid}>
          <div className={styles.mainColumn}>
            {venue.description ? (
              <section className={styles.card}>
                <h2>About this venue</h2>
                <p className={styles.description}>{venue.description}</p>
              </section>
            ) : null}

            <section className={styles.card}>
              <h2>Sports and facilities</h2>
              {venue.sports.length ? (
                <ul className={styles.chipList} aria-label="Sports available at this venue">
                  {venue.sports.map((sport) => <li key={sport.id}>{sport.name}</li>)}
                </ul>
              ) : <p>Sports information is not available.</p>}
              {venue.amenities.length ? (
                <>
                  <h3 className={styles.subheading}>Amenities</h3>
                  <ul className={styles.chipList} aria-label="Venue amenities">
                    {venue.amenities.map((amenity) => <li key={amenity}>{amenity}</li>)}
                  </ul>
                </>
              ) : null}
              <p className={styles.hours}>Open {formatTime(venue.openTime)}–{formatTime(venue.closeTime)}</p>
            </section>

            <section className={styles.card}>
              <h2>Hourly pricing</h2>
              {venue.pricing.length ? (
                <ul className={styles.pricingList}>
                  {venue.pricing.map((item, index) => (
                    <li key={`${item.startTime}-${item.endTime}-${index}`}>
                      <span>{formatTime(item.startTime)}–{formatTime(item.endTime)}</span>
                      <strong>{formatPrice(item.price)}<small>/hr</small></strong>
                    </li>
                  ))}
                </ul>
              ) : <p>Pricing information is not available.</p>}
            </section>
          </div>

          <aside className={`${styles.card} ${styles.slotCard}`}>
            <div className="eyebrow">Choose a time</div>
            <h2>Check availability</h2>
            <div className={styles.field}>
              <span>Sport</span>
              <FilterBar
                variant="dropdown"
                ariaLabel="Sport"
                labels={venue.sports.length ? venue.sports.map((sport) => sport.name) : ["No sports available"]}
                values={venue.sports.length ? venue.sports.map((sport) => String(sport.id)) : [""]}
                activeValue={sportId}
                onChange={changeSport}
                disabled={!venue.sports.length}
              />
            </div>
            <label className={styles.field}>
              <span>Date</span>
              <input type="date" value={date} min={todayInIndia()} onChange={(event) => changeDate(event.target.value)} />
            </label>

            <div className={styles.slotHeading}>
              <h3>Hourly slots</h3>
              {selectedSport ? <span>{selectedSport.name}</span> : null}
            </div>
            {slotsLoading ? <p className={styles.status} role="status">Loading slots…</p> : null}
            {slotsError ? (
              <div className={styles.slotError} role="alert">
                <p>{slotsError}</p>
                <button type="button" className="btn btn-ghost" onClick={() => {
                  setSlotsLoading(true);
                  setSlotsError("");
                  setSlotRefreshVersion((value) => value + 1);
                }}>Retry slots</button>
              </div>
            ) : null}
            {!slotsLoading && !slotsError && slots.length === 0 ? <p className={styles.status}>No hourly slots returned for this date.</p> : null}
            {slots.length ? (
              <div className={styles.slots} aria-label="Available hourly slots">
                {slots.map((slot) => {
                  const isSelected = selectedSlot?.startTime === slot.startTime && selectedSlot?.endTime === slot.endTime;
                  return (
                    <motion.button
                      key={`${slot.startTime}-${slot.endTime}`}
                      type="button"
                      className={`${styles.slot}${slot.available ? ` ${styles.slotAvailable}` : ` ${styles.slotUnavailable}`}${isSelected ? ` ${styles.slotSelected}` : ""}`}
                      disabled={!slot.available || slotsLoading}
                      aria-pressed={isSelected}
                      whileHover={slot.available ? { y: -2 } : undefined}
                      whileTap={slot.available ? { scale: 0.97 } : undefined}
                      transition={{ duration: 0.14 }}
                      onClick={() => chooseSlot(slot)}
                    >
                      <span className="score-mono">{formatTime(slot.startTime)}–{formatTime(slot.endTime)}</span>
                      <strong className="score-mono">{slot.available ? formatPrice(slot.price) : "Booked"}</strong>
                    </motion.button>
                  );
                })}
              </div>
            ) : null}
            {selectedSlot ? (
              <p className={styles.selectionReady} id="selected-slot-note" role="status">
                {selectionStored ? "Selection saved for the next booking step" : "Selection is active on this page"}: {selectedSport?.name}, {date}, {formatTime(selectedSlot.startTime)}–{formatTime(selectedSlot.endTime)} · {formatPrice(selectedSlot.price)}. This does not reserve the slot.
              </p>
            ) : null}
            {selectedSlot?.available && selectionStored ? (
              <Link className={styles.checkoutLink} href="/venues/checkout" aria-describedby="selected-slot-note">
                Continue to checkout →
              </Link>
            ) : null}
          </aside>
        </div>
      </div>
    </main>
  );
}
