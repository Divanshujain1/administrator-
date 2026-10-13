
"use client";

import Link from "next/link";
import { notFound } from "next/navigation";
import { useMemo, useState, type FormEvent } from "react";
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

export default function EventDetailClient({
  eventId,
}: {
  eventId: string;
}) {
  const baseEvent = getEventById(eventId);

  const [registered, setRegistered] = useState(false);
  const [localRegisteredCount, setLocalRegisteredCount] = useState(
    () => baseEvent?.registeredCount ?? 0,
  );
  const [toast, setToast] = useState("");
  const [registrationOpen, setRegistrationOpen] = useState(false);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [teamName, setTeamName] = useState("");
  const [playerNames, setPlayerNames] = useState("");
  const [rulesAccepted, setRulesAccepted] = useState(false);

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
  const unavailable =
    current.status === "closed" ||
    current.status === "full" ||
    spots === 0;

  const isTeamEvent =
    current.type === "community-tournament" ||
    current.type === "city-challenge" ||
    current.type === "corporate-league";

  function showToast(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 2800);
  }

  function handleRegister() {
    if (registered || unavailable) return;
    setRegistrationOpen(true);
  }

  function handleRegistrationSubmit(
    e: FormEvent<HTMLFormElement>,
  ) {
    e.preventDefault();

    if (registered || unavailable || !rulesAccepted) return;

    setRegistered(true);
    setLocalRegisteredCount((count) =>
      Math.min(current.capacity, count + 1),
    );
    setRegistrationOpen(false);

    showToast(
      "Demo registration recorded locally. Not saved to the server.",
    );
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
      // Fall back to the manual copy prompt.
    }

    const ok = window.prompt("Copy this event link:", url);

    if (ok !== null) {
      showToast("Link ready to copy.");
      return true;
    }

    showToast(
      "Couldn’t copy the link. Please copy it from the address bar.",
    );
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
          typeof err === "object" &&
          err &&
          "name" in err
            ? String((err as { name: string }).name)
            : "";

        if (name === "AbortError") return;
      }
    }

    await copyLink();
  }

  function handleDownloadIcs() {
    const content = buildIcsContent(current);
    const blob = new Blob([content], {
      type: "text/calendar;charset=utf-8",
    });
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

              <span className="events-type-badge">
                {eventTypeLabel(current.type)}
              </span>

              <h1>{current.title}</h1>

              <p className="events-detail-lead">
                {current.description}
              </p>

              <div className="events-detail-tags">
                <span>{current.sport}</span>
                <span>{formatStatus(current.status)}</span>
                {current.skillLevel ? (
                  <span>{current.skillLevel}</span>
                ) : null}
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
                  ? "Registered (demo)"
                  : unavailable
                    ? current.status === "closed"
                      ? "Registration closed"
                      : "Event full"
                    : "Register now"}
              </button>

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
                Calendar times use Asia/Kolkata wall-clock values from
                the event listing.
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

          <div className="events-detail-panel events-demo-note">
            <h2>Demo note</h2>
            <p>
              Event registration is a frontend-only demonstration.
              Registration details are not saved to the server, and
              payments are not processed.
            </p>
          </div>
        </div>
      </section>

      {registrationOpen ? (
        <div
          className="events-registration-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              setRegistrationOpen(false);
            }
          }}
        >
          <section
            className="events-detail-panel events-registration-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="registration-title"
          >
            <div className="events-registration-header">
              <div>
                <div className="eyebrow">Join the event</div>
                <h2 id="registration-title">Event registration</h2>
              </div>

              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setRegistrationOpen(false)}
                aria-label="Close registration form"
              >
                Close
              </button>
            </div>

            <p className="events-registration-event-title">
              {current.title}
            </p>

            <div className="events-registration-summary">
              <strong>Registration fee: {formatFee(current.fee)}</strong>
              <p>
                {isTeamEvent
                  ? "Register your team and provide the player details."
                  : "Enter your details to register for this event."}
              </p>
            </div>

            <form onSubmit={handleRegistrationSubmit}>
              <div className="events-registration-field">
                <label htmlFor="registration-name">Full name</label>
                <input
                  id="registration-name"
                  name="fullName"
                  type="text"
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  maxLength={100}
                  required
                />
              </div>

              <div className="events-registration-field">
                <label htmlFor="registration-email">Email address</label>
                <input
                  id="registration-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  maxLength={254}
                  required
                />
              </div>

              <div className="events-registration-field">
                <label htmlFor="registration-phone">Phone number</label>
                <input
                  id="registration-phone"
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  maxLength={20}
                  required
                />
              </div>

              {isTeamEvent ? (
                <>
                  <div className="events-registration-field">
                    <label htmlFor="registration-team">
                      Team name
                    </label>
                    <input
                      id="registration-team"
                      name="teamName"
                      type="text"
                      value={teamName}
                      onChange={(e) => setTeamName(e.target.value)}
                      maxLength={80}
                      required
                    />
                  </div>

                  <div className="events-registration-field">
                    <label htmlFor="registration-players">
                      Player names
                    </label>
                    <textarea
                      id="registration-players"
                      name="playerNames"
                      value={playerNames}
                      onChange={(e) => setPlayerNames(e.target.value)}
                      placeholder="Enter player names, one per line"
                      maxLength={2000}
                      rows={4}
                      required
                    />
                    <p className="events-registration-help">
                      You will act as the team captain in this demo.
                    </p>
                  </div>
                </>
              ) : null}

              {current.rules ? (
                <div className="events-registration-rules">
                  <strong>Event rules</strong>
                  <p>{current.rules}</p>
                </div>
              ) : null}

              <label className="events-registration-consent">
                <input
                  type="checkbox"
                  checked={rulesAccepted}
                  onChange={(e) => setRulesAccepted(e.target.checked)}
                  required
                />
                <span>
                  I have read and agree to the event rules and
                  registration conditions.
                </span>
              </label>

              <div className="events-registration-payment">
                <strong>Payment information</strong>
                <p>
                  No payment will be collected by this demo form.
                  Registration fees are displayed for reference only.
                </p>
              </div>

              <div className="events-registration-buttons">
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setRegistrationOpen(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={!rulesAccepted}
                >
                  Submit demo registration
                </button>
              </div>
            </form>
          </section>
        </div>
      ) : null}

      {toast ? (
        <div className="events-toast" role="status" aria-live="polite">
          {toast}
        </div>
      ) : null}
    </main>
  );
}
