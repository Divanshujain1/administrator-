"use client";

import Link from "next/link";
import { notFound } from "next/navigation";
import { useMemo, useState } from "react";
import {
  buildGoogleCalendarUrl,
  buildIcsContent,
  eventTypeLabel,
  formatEventDate,
  formatEventTime,
  formatFee,
  formatStatus,
  getEventById,
  spotsLeft,
} from "@/lib/events";

export default function EventDetailClient({ eventId }: { eventId: string }) {
  const baseEvent = getEventById(eventId);
  const [registered, setRegistered] = useState(false);
  const [localRegisteredCount, setLocalRegisteredCount] = useState(
    () => baseEvent?.registeredCount ?? 0,
  );
  const [toast, setToast] = useState("");

  const event = useMemo(() => {
    if (!baseEvent) return null;
    return {
      ...baseEvent,
      registeredCount: localRegisteredCount,
      status:
        localRegisteredCount >= baseEvent.capacity
          ? ("full" as const)
          : baseEvent.status === "closed"
            ? ("closed" as const)
            : ("open" as const),
    };
  }, [baseEvent, localRegisteredCount]);

  if (!event) {
    notFound();
    return null;
  }

  const current = event;
  const spots = spotsLeft(current);
  const unavailable = current.status === "closed" || current.status === "full" || spots === 0;

  function showToast(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 2800);
  }

  function handleRegister() {
    if (registered || unavailable) return;
    setRegistered(true);
    setLocalRegisteredCount((count) => Math.min(current.capacity, count + 1));
    showToast("Registered for this demo event (frontend only — not saved on a server).");
  }

  async function copyLink(): Promise<boolean> {
    const url = window.location.href;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        showToast("Link copied.");
        return true;
      }
    } catch {
      // fall through
    }
    const ok = window.prompt("Copy this event link:", url);
    if (ok !== null) {
      showToast("Link ready to copy.");
      return true;
    }
    showToast("Couldn’t copy the link. Please copy it from the address bar.");
    return false;
  }

  async function handleShare() {
    const url = window.location.href;
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: current.title,
          text: current.description,
          url,
        });
        return;
      } catch (err) {
        const name =
          typeof err === "object" && err && "name" in err ? String((err as { name: string }).name) : "";
        if (name === "AbortError") return;
      }
    }
    await copyLink();
  }

  function handleDownloadIcs() {
    const content = buildIcsContent(current);
    const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = objectUrl;
    anchor.download = `${current.id}.ics`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    showToast("Calendar file downloaded.");
  }

  return (
    <main className="events-detail-page">
      <section className="events-detail-hero">
        <div className="container">
          <Link href="/events" className="events-back-link">
            ← Back to Events
          </Link>

          <div className="events-detail-hero-grid">
            <div>
              <div className="eyebrow">Event details</div>
              <span className="events-type-badge">{eventTypeLabel(current.type)}</span>
              <h1>{current.title}</h1>
              <p className="events-detail-lead">{current.description}</p>
              <div className="events-detail-tags">
                <span>{current.sport}</span>
                <span>{formatStatus(current.status)}</span>
                {current.skillLevel ? <span>{current.skillLevel}</span> : null}
              </div>
            </div>

            <aside className="events-detail-aside">
              <div className="events-detail-stat">
                <span>Entry</span>
                <strong>{formatFee(current.fee)}</strong>
              </div>
              <div className="events-detail-stat">
                <span>Spots</span>
                <strong>
                  {spots} left
                  <small>
                    {" "}
                    · {localRegisteredCount}/{current.capacity} registered
                  </small>
                </strong>
              </div>

              <button
                type="button"
                className="btn btn-primary"
                onClick={handleRegister}
                disabled={registered || unavailable}
              >
                {registered
                  ? "Registered"
                  : unavailable
                    ? current.status === "closed"
                      ? "Registration closed"
                      : "Event full"
                    : "Register (demo)"}
              </button>

              <div className="events-detail-actions">
                <button type="button" className="btn btn-ghost" onClick={() => void handleShare()}>
                  Share
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => void copyLink()}>
                  Copy link
                </button>
              </div>

              <div className="events-calendar-actions">
                <button type="button" className="btn btn-dark" onClick={handleDownloadIcs}>
                  Download .ics
                </button>
                <a
                  className="btn btn-ghost"
                  href={buildGoogleCalendarUrl(current)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Google Calendar
                </a>
              </div>
              <p className="events-calendar-note">
                Calendar times use Asia/Kolkata wall-clock values from the event listing.
              </p>
            </aside>
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 10 }}>
        <div className="container events-detail-body">
          <div className="events-detail-panel">
            <h2>When & where</h2>
            <dl className="events-detail-list">
              <div>
                <dt>Date</dt>
                <dd>{formatEventDate(current.date)}</dd>
              </div>
              <div>
                <dt>Time</dt>
                <dd>
                  {formatEventTime(current.startTime)} – {formatEventTime(current.endTime)}
                </dd>
              </div>
              <div>
                <dt>Venue</dt>
                <dd>
                  {current.venue}, {current.city}
                </dd>
              </div>
              {current.organizer ? (
                <div>
                  <dt>Organiser</dt>
                  <dd>{current.organizer}</dd>
                </div>
              ) : null}
            </dl>
          </div>

          {current.highlights?.length ? (
            <div className="events-detail-panel">
              <h2>Highlights</h2>
              <ul className="events-highlights">
                {current.highlights.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ) : null}

          {current.rules ? (
            <div className="events-detail-panel">
              <h2>Rules & information</h2>
              <p>{current.rules}</p>
            </div>
          ) : null}

          <div className="events-detail-panel events-demo-note">
            <h2>Demo note</h2>
            <p>
              Registration, sharing, and calendar actions on this page are frontend-only for Stage 1.
              Nothing is saved to a server or payment system.
            </p>
          </div>
        </div>
      </section>

      {toast ? <div className="events-toast">{toast}</div> : null}
    </main>
  );
}
