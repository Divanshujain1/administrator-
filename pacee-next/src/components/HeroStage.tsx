"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { PACEE_EASE, PACEE_SPRING } from "@/components/MotionPrimitives";
import { fetchHomeEvents } from "@/lib/homeListings";
import { useLocationPreference } from "@/components/LocationProvider";
import DemoBadge from "@/components/DemoBadge";
import {
  formatEventTime,
  spotsLeft,
  type PaceeEvent,
} from "@/lib/events";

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
  const { city } = useLocationPreference();
  const [events, setEvents] = useState<PaceeEvent[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const list = await fetchHomeEvents(city, 8);
        if (cancelled) return;
        setEvents(list.slice(0, 6));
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

  const cityLabel = city || "all cities";

  const featured = pickFeatured(events);
  const sideCards = featured ? others(events, featured.id) : [];
  const openCount = events.filter((e) => e.status === "open").length;
  const spotsTotal = events.reduce((sum, e) => sum + spotsLeft(e), 0);

  return (
    <div className="hero-stage">
      <Image
        className="hero-stage-photo"
        src="/assets/sports/football.jpg"
        alt=""
        fill
        preload
        sizes="(max-width: 980px) 100vw, 50vw"
      />
      <div className="court-lines" />
      <div className="stage-top">
        <div className="stage-label">
          <span className="pulse" />
          {city ? `Explore ${cityLabel}` : "Explore all cities"}
        </div>
        {ready && openCount > 0 ? (
          <div className="stage-stat">
            {openCount} open event{openCount === 1 ? "" : "s"} coming up
          </div>
        ) : null}
      </div>

      {ready && spotsTotal > 0 ? (
        <motion.div
          className="floating-badge two score-mono"
          initial={{ opacity: 0, scale: 0.9, y: -8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ ...PACEE_SPRING, delay: 0.12 }}
        >
          {spotsTotal} spot{spotsTotal === 1 ? "" : "s"} still open
        </motion.div>
      ) : null}

      {!ready ? (
        <div className="hero-stage-empty">
          <p>Loading what’s on…</p>
        </div>
      ) : null}

      {ready && sideCards[0] ? (
        <motion.div
          className="match-card a"
          initial={{ opacity: 0, y: 18, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.36, delay: 0.08, ease: PACEE_EASE }}
          whileHover={{ y: -4, transition: { duration: 0.18 } }}
          whileTap={{ scale: 0.98 }}
        >
          <Link
            href={`/events/${sideCards[0].id}`}
            style={{ display: "block", color: "inherit", textDecoration: "none" }}
            aria-label={`View ${sideCards[0].title}`}
          >
            {sideCards[0].title.startsWith("PACEE Demo ") ? <DemoBadge /> : null}
            <div className="card-top">
              <span className="sport-chip">{sideCards[0].sport.toUpperCase()}</span>
              {sideCards[0].distanceKm != null ? (
                <span className="small score-mono">{sideCards[0].distanceKm.toFixed(1)} km</span>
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
              <span className="small score-mono">
                {sideCards[0].registeredCount}/{sideCards[0].capacity} registered
              </span>
              <span className="mini-btn">
                {spotsLeft(sideCards[0]) > 0
                  ? `${spotsLeft(sideCards[0])} spots left`
                  : "Full"}
              </span>
            </div>
          </Link>
        </motion.div>
      ) : null}

      {ready && sideCards[1] ? (
        <motion.div
          className="match-card b"
          initial={{ opacity: 0, y: 18, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.36, delay: 0.16, ease: PACEE_EASE }}
          whileHover={{ y: -4, transition: { duration: 0.18 } }}
          whileTap={{ scale: 0.98 }}
        >
          <Link
            href={`/events/${sideCards[1].id}`}
            style={{ display: "block", color: "inherit", textDecoration: "none" }}
            aria-label={`View ${sideCards[1].title}`}
          >
            {sideCards[1].title.startsWith("PACEE Demo ") ? <DemoBadge /> : null}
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
              <span className="small score-mono">
                {sideCards[1].registeredCount}/{sideCards[1].capacity} registered
              </span>
              <span className="mini-btn">View event</span>
            </div>
          </Link>
        </motion.div>
      ) : null}

      {ready && featured ? (
        <motion.div
          className="match-card c"
          initial={{ opacity: 0, y: 18, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.38, delay: 0.24, ease: PACEE_EASE }}
          whileHover={{ y: -4, transition: { duration: 0.18 } }}
          whileTap={{ scale: 0.98 }}
        >
          <Link
            aria-label={`View ${featured.title}`}
            style={{ display: "block", color: "inherit", textDecoration: "none" }}
            href={`/events/${featured.id}`}
          >
            {featured.title.startsWith("PACEE Demo ") ? <DemoBadge /> : null}
            <div className="card-top">
              <span className="sport-chip">{featured.sport.toUpperCase()}</span>
              <span className="small">{featured.city}</span>
            </div>
            <h3 className="match-title">
              {featured.title} · {featured.venue}
            </h3>
            <div className="match-meta">
              {relativeWhen(featured.date, featured.startTime, featured.endTime)}
              {featured.skillLevel ? ` · ${featured.skillLevel}` : ""}
            </div>
            <div className="join-row">
              <span className="small score-mono">
                {featured.registeredCount}/{featured.capacity} registered
              </span>
              <span className="mini-btn">
                {spotsLeft(featured) > 0
                  ? `${spotsLeft(featured)} spots left`
                  : "Full"}
              </span>
            </div>
          </Link>
        </motion.div>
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
