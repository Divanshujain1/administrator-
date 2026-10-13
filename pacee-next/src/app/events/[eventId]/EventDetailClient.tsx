"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";
import { getAuthToken } from "@/lib/auth";
import {
  buildGoogleCalendarUrl,
  buildIcsContent,
  EVENT_TYPE_LABELS,
  formatEventDate,
  formatEventTime,
  formatFee,
  formatStatus,
  spotsLeft,
  type EventStatus,
  type EventTypeId,
  type PaceeEvent,
} from "@/lib/events";
import { formatDistanceKm, requestBrowserCoords } from "@/lib/location";

type ApiEvent = PaceeEvent & {
  distanceKm?: number | null;
  status: EventStatus;
  myRole?: "player" | "viewer" | null;
};

export default function EventDetailClient({
  eventId,
}: {
  eventId: string;
}) {
  const router = useRouter();
  const [event, setEvent] = useState<ApiEvent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notFound, setNotFound] = useState(false);
  const [toast, setToast] = useState("");
  const [busy, setBusy] = useState(false);

  const loadEvent = useCallback(async () => {
    setLoading(true);
    setError("");
    setNotFound(false);

    try {
      const token = await getAuthToken();
      const params = new URLSearchParams();
      const geo = await requestBrowserCoords();
      if (geo.status === "granted" && geo.coords) {
        params.set("lat", String(geo.coords.lat));
        params.set("lng", String(geo.coords.lng));
      }

      const qs = params.toString();
      const data = await api<{ event: ApiEvent }>(
        `/api/v1/events/${encodeURIComponent(eventId)}${qs ? `?${qs}` : ""}`,
        token ? { token } : {},
      );
      setEvent(data.event);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        setNotFound(true);
        setEvent(null);
        return;
      }
      setError(
        err instanceof Error ? err.message : "Failed to load this event.",
      );
      setEvent(null);
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    void loadEvent();
  }, [loadEvent]);

  function showToast(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 2800);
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
    if (!event) return;
    const url = window.location.href;
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: event.title,
          text: event.description,
          url,
        });
        return;
      } catch (err) {
        const name =
          typeof err === "object" && err && "name" in err
            ? String((err as { name: string }).name)
            : "";
        if (name === "AbortError") return;
      }
    }
    await copyLink();
  }

  function handleDownloadIcs() {
    if (!event) return;
    const content = buildIcsContent(event);
    const blob = new Blob([content], {
      type: "text/calendar;charset=utf-8",
    });
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = objectUrl;
    anchor.download = `${event.id}.ics`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    showToast("Calendar file downloaded.");
  }

  async function handleRegister(role: "player" | "viewer") {
    if (!event || busy) return;
    setBusy(true);
    try {
      const token = await getAuthToken();
      if (!token) {
        router.push("/login");
        return;
      }
      const data = await api<{ event: ApiEvent; role: string; upgraded?: boolean }>(
        `/api/v1/events/${encodeURIComponent(eventId)}/register`,
        { method: "POST", token, body: { role } },
      );
      setEvent(data.event);
      showToast(
        data.upgraded
          ? "Upgraded to player."
          : role === "viewer"
            ? "You’re watching this event."
            : "You’re registered as a player.",
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not register for this event.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleCancelRegistration() {
    if (!event || busy) return;
    setBusy(true);
    try {
      const token = await getAuthToken();
      if (!token) {
        router.push("/login");
        return;
      }
      const data = await api<{ event: ApiEvent }>(
        `/api/v1/events/${encodeURIComponent(eventId)}/register`,
        { method: "DELETE", token },
      );
      setEvent(data.event);
      showToast("Registration cancelled.");
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : "Could not cancel your registration.",
      );
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <main className="events-detail-page">
        <section className="events-detail-hero">
          <div className="container">
            <Link href="/events" className="events-back-link">
              ← Back to Events
            </Link>
            <p className="events-detail-lead">Loading event…</p>
          </div>
        </section>
      </main>
    );
  }

  if (notFound) {
    return (
      <main className="events-detail-page">
        <section className="events-detail-hero">
          <div className="container">
            <Link href="/events" className="events-back-link">
              ← Back to Events
            </Link>
            <h1>Event not found</h1>
            <p className="events-detail-lead">
              This event may be private, company-only, or no longer available.
            </p>
          </div>
        </section>
      </main>
    );
  }

  if (error || !event) {
    return (
      <main className="events-detail-page">
        <section className="events-detail-hero">
          <div className="container">
            <Link href="/events" className="events-back-link">
              ← Back to Events
            </Link>
            <h1>Unable to load event</h1>
            <p className="events-detail-lead">{error || "Something went wrong."}</p>
          </div>
        </section>
      </main>
    );
  }

  const current = event;
  const spots = spotsLeft(current);
  const unavailable =
    current.status === "closed" ||
    current.status === "cancelled" ||
    current.status === "full" ||
    spots === 0;
  const distanceLabel = formatDistanceKm(current.distanceKm);
  const typeLabel =
    EVENT_TYPE_LABELS[current.type as EventTypeId] || current.type;
  const myRole = current.myRole ?? null;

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
              <span className="events-type-badge">{typeLabel}</span>
              <h1>{current.title}</h1>
              <p className="events-detail-lead">{current.description}</p>
              <div className="events-detail-tags">
                <span>{current.sport}</span>
                <span>{formatStatus(current.status)}</span>
                {current.skillLevel ? <span>{current.skillLevel}</span> : null}
                {distanceLabel ? <span>{distanceLabel}</span> : null}
                {myRole ? <span>You’re a {myRole}</span> : null}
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
                    · {current.registeredCount}/{current.capacity} registered
                  </small>
                </strong>
              </div>

              {myRole ? (
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={busy}
                  onClick={() => void handleCancelRegistration()}
                >
                  {busy ? "Updating…" : "Cancel registration"}
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={busy || unavailable}
                  onClick={() => void handleRegister("player")}
                >
                  {busy
                    ? "Registering…"
                    : unavailable
                      ? current.status === "closed" ||
                        current.status === "cancelled"
                        ? "Registration closed"
                        : "Event full"
                      : "Register as player"}
                </button>
              )}

              {!myRole && !unavailable ? (
                <button
                  type="button"
                  className="btn btn-ghost"
                  disabled={busy}
                  onClick={() => void handleRegister("viewer")}
                  style={{ marginTop: 8 }}
                >
                  Watch as viewer
                </button>
              ) : null}

              {myRole === "viewer" && !unavailable ? (
                <button
                  type="button"
                  className="btn btn-ghost"
                  disabled={busy}
                  onClick={() => void handleRegister("player")}
                  style={{ marginTop: 8 }}
                >
                  Upgrade to player
                </button>
              ) : null}

              <div className="events-detail-actions">
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => void handleShare()}
                >
                  Share
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => void copyLink()}
                >
                  Copy link
                </button>
              </div>

              <div className="events-calendar-actions">
                <button
                  type="button"
                  className="btn btn-dark"
                  onClick={handleDownloadIcs}
                >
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
                Calendar times use Asia/Kolkata wall-clock values from the event
                listing. Payments are not collected yet.
              </p>
            </aside>
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 10 }}>
        <div className="container events-detail-body">
          <div className="events-detail-panel">
            <h2>When &amp; where</h2>
            <dl className="events-detail-list">
              <div>
                <dt>Date</dt>
                <dd>{formatEventDate(current.date)}</dd>
              </div>
              <div>
                <dt>Time</dt>
                <dd>
                  {formatEventTime(current.startTime)} –{" "}
                  {formatEventTime(current.endTime)}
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
              <h2>Rules &amp; information</h2>
              <p>{current.rules}</p>
            </div>
          ) : null}
        </div>
      </section>

      {toast ? (
        <div className="events-toast" role="status" aria-live="polite">
          {toast}
        </div>
      ) : null}
    </main>
  );
}
