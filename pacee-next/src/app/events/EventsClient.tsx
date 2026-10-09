"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import FilterBar from "@/components/FilterBar";
import Reveal from "@/components/Reveal";
import {
  EVENT_FILTERS,
  EVENT_TYPES,
  eventTypeLabel,
  filterEventsByType,
  formatEventDate,
  formatEventTime,
  formatFee,
  formatStatus,
  spotsLeft,
  type EventTypeId,
  type PaceeEvent,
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

function EventCard({ event }: { event: PaceeEvent }) {
  const visual = visualForSport(event.sport);
  const spots = spotsLeft(event);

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
  const [activeType, setActiveType] = useState<string>("all");

  const filtered = useMemo(() => {
    if (activeType === "all" || activeType === "") {
      return filterEventsByType("all");
    }
    if ((EVENT_TYPES as readonly string[]).includes(activeType)) {
      return filterEventsByType(activeType as EventTypeId);
    }
    return filterEventsByType("all");
  }, [activeType]);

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
          <FilterBar
            labels={EVENT_FILTERS.map((filter) => filter.label)}
            values={EVENT_FILTERS.map((filter) => filter.value)}
            activeValue={activeType}
            onChange={setActiveType}
          />
          <p className="events-count">
            Showing <strong>{filtered.length}</strong>{" "}
            {filtered.length === 1 ? "event" : "events"}
            {activeType !== "all" && activeType
              ? ` · ${eventTypeLabel(activeType as EventTypeId)}`
              : ""}
          </p>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 20 }}>
        <div className="container">
          {filtered.length === 0 ? (
            <div className="empty-state events-empty">
              <h3>No events in this category</h3>
              <p>Try another type, or browse everything on PACEE Events.</p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setActiveType("all")}
              >
                Show all events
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
