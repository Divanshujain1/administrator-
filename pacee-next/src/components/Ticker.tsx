"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useLocationPreference } from "@/components/LocationProvider";
import {
  formatEventDate,
  formatEventTime,
  spotsLeft,
  type PaceeEvent,
} from "@/lib/events";

type EventsResponse = {
  events?: PaceeEvent[];
};

function formatItem(event: PaceeEvent): string {
  const left = spotsLeft(event);
  const when = `${formatEventDate(event.date)} · ${formatEventTime(event.startTime)}`;
  if (left > 0) {
    return `${event.sport} · ${event.venue} · ${event.registeredCount}/${event.capacity} joined · ${left} left`;
  }
  return `${event.sport} · ${event.title} · ${when} · ${event.venue}`;
}

function TickerItems({
  events,
  suffix,
}: {
  events: PaceeEvent[];
  suffix: string;
}) {
  return (
    <>
      {events.map((event) => (
        <span key={`${event.id}-${suffix}`} className="ticker-item">
          <Link href={`/events/${event.id}`} aria-label={`View ${event.title}`}>
            {formatItem(event)}
          </Link>
          <i className="ticker-dot" aria-hidden="true" />
        </span>
      ))}
    </>
  );
}

export default function Ticker() {
  const { city } = useLocationPreference();
  const [events, setEvents] = useState<PaceeEvent[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const params = new URLSearchParams({ sort: "soonest", limit: "8" });
        if (city) params.set("city", city);
        const data = await api<EventsResponse>(`/api/v1/events?${params.toString()}`);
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
  }, [city]);

  if (!ready) return null;
  if (!events.length) return null;

  return (
    <div className="ticker">
      <div className="ticker-track">
        <TickerItems events={events} suffix="1" />
        <TickerItems events={events} suffix="2" />
      </div>
    </div>
  );
}
