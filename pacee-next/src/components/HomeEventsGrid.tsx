"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Reveal from "@/components/Reveal";
import { api } from "@/lib/api";
import {
  eventTypeLabel,
  formatEventDate,
  formatEventTime,
  formatFee,
  spotsLeft,
  type PaceeEvent,
} from "@/lib/events";

type EventsResponse = {
  events?: PaceeEvent[];
};

function pickFeatured(events: PaceeEvent[]): PaceeEvent | null {
  if (!events.length) return null;
  return (
    events.find((e) => /mixer|tournament|challenge|league/i.test(`${e.type} ${e.title}`)) ||
    events.find((e) => e.fee > 0) ||
    events[0]
  );
}

function coverFor(event: PaceeEvent): string | null {
  if (/padel/i.test(`${event.sport} ${event.title}`)) {
    return "/assets/padel-mixer-current.png";
  }
  return null;
}

function shortType(type: string): string {
  const label = eventTypeLabel(type);
  if (label.length <= 18) return label.toUpperCase();
  return label
    .split(" ")
    .slice(0, 2)
    .join(" ")
    .toUpperCase();
}

export default function HomeEventsGrid() {
  const [events, setEvents] = useState<PaceeEvent[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const data = await api<EventsResponse>(
          `/api/v1/events?${new URLSearchParams({
            sort: "soonest",
            limit: "8",
            city: "Pune",
          }).toString()}`,
        );
        if (cancelled) return;
        const list = (Array.isArray(data.events) ? data.events : []).filter(
          (e) => e.status === "open" || e.status === "full",
        );
        setEvents(list);
      } catch {
        if (!cancelled) setEvents([]);
      } finally {
        if (!cancelled) setReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const featured = pickFeatured(events);
  const side = featured
    ? events.filter((e) => e.id !== featured.id).slice(0, 2)
    : [];
  const cover = featured ? coverFor(featured) : null;

  if (!ready) {
    return (
      <div className="event-grid home-events">
        <div className="event-large home-events-empty">
          <p>Loading events…</p>
        </div>
      </div>
    );
  }

  if (!featured) {
    return (
      <div className="event-grid home-events">
        <div className="event-large home-events-empty">
          <p>No open events in Pune yet.</p>
          <Link className="btn btn-primary" href="/events">
            Browse events
          </Link>
          <Link className="btn btn-ghost" href="/events/new" style={{ marginTop: 8 }}>
            Host one
          </Link>
        </div>
      </div>
    );
  }

  const featuredSpots = spotsLeft(featured);
  const timeRange = `${formatEventTime(featured.startTime)}${
    featured.endTime ? ` – ${formatEventTime(featured.endTime)}` : ""
  }`;

  return (
    <div className="event-grid home-events">
      <Link
        aria-label={`Open ${featured.title}`}
        className={`event-large home-event-feature reveal visible${cover ? " with-image" : ""}`}
        href={`/events/${featured.id}`}
      >
        {cover ? (
          <img alt={featured.title} className="event-cover" src={cover} />
        ) : null}
        <div className="home-event-feature-top">
          <span className="home-event-chip">{featured.sport}</span>
          <span className="home-event-chip muted">
            {featured.registeredCount}/{featured.capacity} registered
          </span>
        </div>
        <div className="home-event-feature-body">
          <p className="home-event-kicker">
            {formatEventDate(featured.date)} · {featured.venue} · {featured.city}
          </p>
          <h3>{featured.title}</h3>
          <p className="home-event-sub">
            {timeRange} · {formatFee(featured.fee)} ·{" "}
            {featuredSpots > 0 ? `${featuredSpots} spots left` : "Full"}
          </p>
        </div>
      </Link>

      <div className="event-small">
        {side[0] ? (
          <Link
            className="event-mini orange home-event-mini reveal visible"
            href={`/events/${side[0].id}`}
            aria-label={`Open ${side[0].title}`}
          >
            <span className="home-event-chip light">{shortType(side[0].type)}</span>
            <div className="home-event-mini-body">
              <h3>{side[0].title}</h3>
              <p>
                {side[0].venue} · {side[0].registeredCount}/{side[0].capacity} registered
              </p>
            </div>
          </Link>
        ) : (
          <Reveal as="article" className="event-mini orange home-event-mini home-events-slot">
            <div className="home-event-mini-body">
              <h3>More events coming</h3>
              <p>Host one on PACEE</p>
            </div>
          </Reveal>
        )}

        {side[1] ? (
          <Link
            className="event-mini home-event-mini reveal visible"
            href={`/events/${side[1].id}`}
            aria-label={`Open ${side[1].title}`}
          >
            <span className="home-event-chip light">{shortType(side[1].type)}</span>
            <div className="home-event-mini-body">
              <h3>{side[1].title}</h3>
              <p>
                {side[1].venue} · {formatFee(side[1].fee)}
              </p>
            </div>
          </Link>
        ) : (
          <Reveal as="article" className="event-mini home-event-mini home-events-slot">
            <div className="home-event-mini-body">
              <h3>Browse the full calendar</h3>
              <p>
                <Link href="/events">Explore events</Link>
              </p>
            </div>
          </Reveal>
        )}
      </div>
    </div>
  );
}
