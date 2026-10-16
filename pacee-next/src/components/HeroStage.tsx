"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import {
  eventTypeLabel,
  formatEventTime,
  spotsLeft,
  type PaceeEvent,
} from "@/lib/events";

type EventsResponse = {
  events?: PaceeEvent[];
};

function dayLabel(date: string): string {
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  const tomorrowDate = new Date(`${today}T12:00:00`);
  tomorrowDate.setDate(tomorrowDate.getDate() + 1);
  const tomorrow = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(tomorrowDate);

  if (date === today) return "Tonight";
  if (date === tomorrow) return "Tomorrow";
  const parsed = new Date(`${date}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return date;
  return parsed.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

function relativeWhen(date: string, startTime: string, endTime?: string): string {
  const start = formatEventTime(startTime);
  const range = endTime ? `${start}–${formatEventTime(endTime)}` : start;
  return `${dayLabel(date)} · ${range}`;
}

function pickFeatured(events: PaceeEvent[]): PaceeEvent | null {
  if (!events.length) return null;
  const featured =
    events.find((e) => /mixer|tournament|challenge|league/i.test(`${e.type} ${e.title}`)) ||
    events.find((e) => e.fee > 0) ||
    events[0];
  return featured;
}

function others(events: PaceeEvent[], featuredId: string): PaceeEvent[] {
  return events.filter((e) => e.id !== featuredId).slice(0, 2);
}

export default function HeroStage() {
  const [events, setEvents] = useState<PaceeEvent[]>([]);
  const [cityLabel, setCityLabel] = useState("Pune");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const params = new URLSearchParams({
          sort: "soonest",
          limit: "6",
          city: "Pune",
        });
        const data = await api<EventsResponse>(`/api/v1/events?${params.toString()}`);
        if (cancelled) return;
        const list = Array.isArray(data.events) ? data.events : [];
        setEvents(list.filter((e) => e.status === "open" || e.status === "full").slice(0, 6));
        if (list[0]?.city) setCityLabel(list[0].city);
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
  const sideCards = featured ? others(events, featured.id) : [];
  const openCount = events.filter((e) => e.status === "open").length;
  const spotsTotal = events.reduce((sum, e) => sum + spotsLeft(e), 0);

  return (
    <div className="hero-stage">
      <div className="court-lines" />
      <div className="stage-top">
        <div className="stage-label">
          <span className="pulse" />
          Live in {cityLabel}
        </div>
        {ready && openCount > 0 ? (
          <div className="stage-stat">
            {openCount} open event{openCount === 1 ? "" : "s"} coming up
          </div>
        ) : null}
      </div>

      {ready && spotsTotal > 0 ? (
        <div className="floating-badge two">
          {spotsTotal} spot{spotsTotal === 1 ? "" : "s"} still open
        </div>
      ) : null}

      {!ready ? (
        <div className="hero-stage-empty">
          <p>Loading what’s on…</p>
        </div>
      ) : null}

      {ready && sideCards[0] ? (
        <Link
          href={`/events/${sideCards[0].id}`}
          className="match-card a"
          aria-label={`View ${sideCards[0].title}`}
        >
          <div className="card-top">
            <span className="sport-chip">{sideCards[0].sport.toUpperCase()}</span>
            {sideCards[0].distanceKm != null ? (
              <span className="small">{sideCards[0].distanceKm.toFixed(1)} km</span>
            ) : (
              <span className="small">{sideCards[0].city}</span>
            )}
          </div>
          <h3 className="match-title">
            {sideCards[0].title} · {sideCards[0].venue}
          </h3>
          <div className="match-meta">
            {relativeWhen(sideCards[0].date, sideCards[0].startTime)}
            {sideCards[0].skillLevel ? ` · ${sideCards[0].skillLevel}` : ""}
          </div>
          <div className="join-row">
            <span className="small">
              {sideCards[0].registeredCount}/{sideCards[0].capacity} registered
            </span>
            <span className="mini-btn">
              {spotsLeft(sideCards[0]) > 0
                ? `${spotsLeft(sideCards[0])} spots left`
                : "Full"}
            </span>
          </div>
        </Link>
      ) : null}

      {ready && sideCards[1] ? (
        <Link
          href={`/events/${sideCards[1].id}`}
          className="match-card b"
          aria-label={`View ${sideCards[1].title}`}
        >
          <div className="card-top">
            <span className="sport-chip">{sideCards[1].sport.toUpperCase()}</span>
            <span className="small">{sideCards[1].city}</span>
          </div>
          <h3 className="match-title">
            {sideCards[1].title} · {sideCards[1].venue}
          </h3>
          <div className="match-meta">
            {relativeWhen(sideCards[1].date, sideCards[1].startTime)}
            {sideCards[1].skillLevel ? ` · ${sideCards[1].skillLevel}` : ""}
          </div>
          <div className="join-row">
            <span className="small">
              {sideCards[1].registeredCount}/{sideCards[1].capacity} registered
            </span>
            <span className="mini-btn">View event</span>
          </div>
        </Link>
      ) : null}

      {ready && featured ? (
        <Link
          aria-label={`View ${featured.title}`}
          className="match-card c"
          href={`/events/${featured.id}`}
        >
          <div className="card-top">
            <span className="sport-chip">
              {eventTypeLabel(featured.type).toUpperCase()}
            </span>
          </div>
          <h3 className="match-title">
            {featured.title} · {featured.venue}
          </h3>
          <div className="match-meta">
            {relativeWhen(featured.date, featured.startTime, featured.endTime)} ·{" "}
            {featured.registeredCount}/{featured.capacity} players
          </div>
          <div className="join-row">
            <span>
              {featured.fee > 0
                ? `From ₹${featured.fee.toLocaleString("en-IN")}`
                : featured.highlights?.[0] || "Free entry"}
            </span>
            <span className="mini-btn">
              {spotsLeft(featured) > 0 ? "View event" : "Full"}
            </span>
          </div>
        </Link>
      ) : null}

      {ready && !featured ? (
        <div className="hero-stage-empty">
          <p>No open events in {cityLabel} yet.</p>
          <Link className="btn btn-primary" href="/events">
            Browse events
          </Link>
          <Link className="btn btn-ghost" href="/events/new" style={{ marginTop: 8 }}>
            Host one
          </Link>
        </div>
      ) : null}
    </div>
  );
}
