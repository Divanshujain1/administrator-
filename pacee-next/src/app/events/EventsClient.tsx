"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import FilterBar from "@/components/FilterBar";
import LocationControl from "@/components/LocationControl";
import { useLocationPreference } from "@/components/LocationProvider";
import Reveal from "@/components/Reveal";
import { formatDistanceKm } from "@/lib/location";
import {
  EVENT_FILTERS,
  EVENT_TYPES,
  discoverEvents,
  eventTypeLabel,
  formatEventDate,
  formatEventTime,
  formatFee,
  formatStatus,
  listEventSports,
  spotsLeft,
  type EventTypeId,
  type PaceeEventWithDistance,
} from "@/lib/events";

function visualForSport(sport: string) {
  switch (sport.toLowerCase()) {
    case "football":
      return { background: "#171715" };
    case "badminton":
      return { background: "linear-gradient(135deg,#FA4402,#ff7e47)" };
    case "cricket":
      return { background: "#dad8cf" };
    case "basketball":
      return { background: "linear-gradient(135deg,#ffb38f,#FA4402)" };
    case "pickleball":
      return { background: "#173E32" };
    case "table tennis":
      return { background: "linear-gradient(135deg,#222,#555)" };
    default:
      return { background: "#232321" };
  }
}

function EventCard({ event }: { event: PaceeEventWithDistance }) {
  const visual = visualForSport(event.sport);
  const spots = spotsLeft(event);
  const distanceLabel = formatDistanceKm(event.distanceKm);

  return (
    <Reveal as="article" className="listing-card events-card">
      <Link href={`/events/${event.id}`} className="events-card-link">
        <div className="visual" style={{ background: visual.background }}>
          <div className="field-lines" />
          <span className="visual-tag">{event.sport.toUpperCase()}</span>
          <span className={`events-status-chip status-${event.status}`}>
            {formatStatus(event.status)}
          </span>
        </div>
        <div className="body">
          <span className="events-type-badge">{eventTypeLabel(event.type)}</span>
          <h3>{event.title}</h3>
          <div className="info">
            {formatEventDate(event.date)} · {formatEventTime(event.startTime)} –{" "}
            {formatEventTime(event.endTime)}
          </div>
          <div className="info">
            {event.venue} · {event.city}
            {distanceLabel ? ` · ${distanceLabel}` : ""}
          </div>
          <div className="bottom">
            <span>
              <b>{formatFee(event.fee)}</b>
              <br />
              <small>
                {spots === 0
                  ? "No spots left"
                  : `${spots} ${spots === 1 ? "spot" : "spots"} left · ${event.capacity} cap`}
              </small>
            </span>
            <span className="events-card-cta">View details →</span>
          </div>
        </div>
      </Link>
    </Reveal>
  );
}

export default function EventsClient() {
  const { city, coords } = useLocationPreference();
  const [activeType, setActiveType] = useState<string>("all");
  const [sport, setSport] = useState("");
  const [dateMode, setDateMode] = useState<"all" | "upcoming" | "this-week">("all");
  const [maxDistanceKm, setMaxDistanceKm] = useState("");
  const sports = useMemo(() => listEventSports(), []);

  const filtered = useMemo(() => {
    const type =
      activeType === "all" || activeType === ""
        ? "all"
        : (EVENT_TYPES as readonly string[]).includes(activeType)
          ? (activeType as EventTypeId)
          : "all";

    return discoverEvents({
      type,
      city,
      sport: sport || null,
      dateMode,
      userCoords: coords,
      maxDistanceKm: coords && maxDistanceKm ? Number(maxDistanceKm) : null,
    });
  }, [activeType, city, sport, dateMode, coords, maxDistanceKm]);

  return (
    <main className="events-page">
      <section className="page-hero">
        <div className="container">
          <div className="eyebrow">PACEE Events</div>
          <h1>Find an event worth showing up for.</h1>
          <p className="subhead">
            Organised matches, community tournaments, open days, city challenges, corporate leagues,
            and coaching — with the details you need before you commit.
          </p>
          <p className="demo-note">Demo catalog — filtered on your device, not live Events data.</p>

          <div className="page-tools">
            <LocationControl />
            <div className="venues-filter-row">
              <label className="location-field">
                <span>Sport</span>
                <select value={sport} onChange={(event) => setSport(event.target.value)}>
                  <option value="">All sports</option>
                  {sports.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="location-field">
                <span>Date</span>
                <select
                  value={dateMode}
                  onChange={(event) =>
                    setDateMode(event.target.value as "all" | "upcoming" | "this-week")
                  }
                >
                  <option value="all">All dates</option>
                  <option value="upcoming">Upcoming</option>
                  <option value="this-week">This week</option>
                </select>
              </label>
              <label className="location-field">
                <span>Distance</span>
                <select
                  value={maxDistanceKm}
                  disabled={!coords}
                  onChange={(event) => setMaxDistanceKm(event.target.value)}
                >
                  <option value="">Any distance</option>
                  <option value="10">Within 10 km</option>
                  <option value="25">Within 25 km</option>
                  <option value="50">Within 50 km</option>
                </select>
              </label>
            </div>
            <div className="page-tools-filters">
              <FilterBar
                labels={EVENT_FILTERS.map((filter) => filter.label)}
                values={EVENT_FILTERS.map((filter) => filter.value)}
                activeValue={activeType}
                onChange={setActiveType}
              />
            </div>
          </div>
          <p className="events-count">
            Showing <strong>{filtered.length}</strong>{" "}
            {filtered.length === 1 ? "event" : "events"}
            {` · ${city}`}
            {activeType !== "all" && activeType
              ? ` · ${eventTypeLabel(activeType as EventTypeId)}`
              : ""}
            {coords ? " · nearest-first (approx.)" : " · sorted by date"}
          </p>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 20 }}>
        <div className="container">
          {filtered.length === 0 ? (
            <div className="empty-state events-empty">
              <h3>No events match these filters</h3>
              <p>Try another city, sport, or date range.</p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setActiveType("all");
                  setSport("");
                  setDateMode("all");
                  setMaxDistanceKm("");
                }}
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="listing-grid">
              {filtered.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
