"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { authMessage } from "@/lib/auth";
import {
  eventTypeLabel,
  formatEventDate,
  formatEventTime,
  formatStatus,
  partitionMyEvents,
} from "@/lib/events";
import {
  fetchConnections,
  fetchMyBookings,
  fetchMyEvents,
  fetchMyMatchesPreview,
  type Booking,
  type Connection,
  type MatchPreview,
  type MyEvent,
} from "@/lib/profile";

const PREF_KEY = "pacee-notification-prefs";

type Prefs = { matches: boolean; messages: boolean; bookings: boolean };

const defaultPrefs: Prefs = { matches: true, messages: true, bookings: true };

function loadPrefs(): Prefs {
  if (typeof window === "undefined") return defaultPrefs;
  try {
    const raw = window.localStorage.getItem(PREF_KEY);
    return raw ? { ...defaultPrefs, ...JSON.parse(raw) } : defaultPrefs;
  } catch {
    return defaultPrefs;
  }
}

export default function MyActivityPage() {
  const router = useRouter();
  const { ready, user, token } = useAuth();
  const [upcoming, setUpcoming] = useState<MatchPreview[]>([]);
  const [recent, setRecent] = useState<MatchPreview[]>([]);
  const [connections, setConnections] = useState<Connection[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [registeredEvents, setRegisteredEvents] = useState<MyEvent[]>([]);
  const [hostedEvents, setHostedEvents] = useState<MyEvent[]>([]);
  const [error, setError] = useState("");
  const [prefs, setPrefs] = useState<Prefs>(defaultPrefs);

  useEffect(() => {
    setPrefs(loadPrefs());
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (!user || !token) {
      router.replace("/signin");
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const [matches, people, mine, events] = await Promise.all([
          fetchMyMatchesPreview(token),
          fetchConnections(token),
          fetchMyBookings(token),
          fetchMyEvents(token),
        ]);
        if (cancelled) return;
        setUpcoming(matches.upcoming);
        setRecent(matches.recent);
        setConnections(people.connections);
        setBookings(mine.bookings);
        setRegisteredEvents(Array.isArray(events.events) ? events.events : []);
        setHostedEvents(Array.isArray(events.hostedEvents) ? events.hostedEvents : []);
      } catch (err) {
        if (!cancelled) setError(authMessage(err));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [ready, user, token, router]);

  const { upcoming: upcomingRegistrations, past: pastRegistrations } = useMemo(
    () => partitionMyEvents(registeredEvents),
    [registeredEvents],
  );
  const { upcoming: upcomingHosted, past: pastHosted } = useMemo(
    () => partitionMyEvents(hostedEvents),
    [hostedEvents],
  );

  function toggle(key: keyof Prefs) {
    setPrefs((current) => {
      const next = { ...current, [key]: !current[key] };
      window.localStorage.setItem(PREF_KEY, JSON.stringify(next));
      return next;
    });
  }

  if (!ready || !user || !token) {
    return (
      <main className="product-hero">
        <div className="container">
          <p className="small">Loading…</p>
        </div>
      </main>
    );
  }

  return (
    <main className="product-hero">
      <div className="container product-grid">
        <div className="product-main">
          <section className="profile-cover">
            <div className="eyebrow" style={{ color: "#fff" }}>
              My activity
            </div>
            <div className="profile-identity">
              <div className="profile-id-copy">
                <h1>Matches, events, people, bookings</h1>
                <span>Everything tied to this PACEE account.</span>
              </div>
              <div className="profile-hero-actions">
                <Link className="btn btn-white" href="/profile">
                  Back to profile
                </Link>
              </div>
            </div>
          </section>

          {error ? (
            <section className="product-card">
              <p className="notice error">{error}</p>
            </section>
          ) : null}

          <section className="product-card" id="events">
            <h2>My registrations</h2>
            {!registeredEvents.length ? (
              <p className="notice">
                You haven&apos;t registered for any events yet.{" "}
                <Link href="/events">Browse events →</Link>
              </p>
            ) : (
              <>
                <h3 style={{ marginTop: 0, fontSize: 15 }}>Upcoming</h3>
                {upcomingRegistrations.length ? (
                  <div className="match-list">
                    {upcomingRegistrations.map((event) => (
                      <EventRow key={event.id} event={event} />
                    ))}
                  </div>
                ) : (
                  <p className="notice">No upcoming event registrations.</p>
                )}

                <h3 style={{ marginTop: 22, fontSize: 15 }}>Past / closed</h3>
                {pastRegistrations.length ? (
                  <div className="match-list">
                    {pastRegistrations.map((event) => (
                      <EventRow key={event.id} event={event} />
                    ))}
                  </div>
                ) : (
                  <p className="notice">No past events yet.</p>
                )}
              </>
            )}
          </section>

          <section className="product-card" id="hosted-events">
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                marginBottom: 8,
              }}
            >
              <h2 style={{ margin: 0 }}>My events</h2>
              <Link className="btn btn-ghost" href="/events/new">
                Host an event
              </Link>
            </div>
            {!hostedEvents.length ? (
              <p className="notice">
                You haven&apos;t hosted any events yet.{" "}
                <Link href="/events/new">Create one →</Link>
              </p>
            ) : (
              <>
                <h3 style={{ marginTop: 12, fontSize: 15 }}>Upcoming</h3>
                {upcomingHosted.length ? (
                  <div className="match-list">
                    {upcomingHosted.map((event) => (
                      <EventRow key={event.id} event={event} hosted />
                    ))}
                  </div>
                ) : (
                  <p className="notice">No upcoming hosted events.</p>
                )}

                <h3 style={{ marginTop: 22, fontSize: 15 }}>Past / closed</h3>
                {pastHosted.length ? (
                  <div className="match-list">
                    {pastHosted.map((event) => (
                      <EventRow key={event.id} event={event} hosted />
                    ))}
                  </div>
                ) : (
                  <p className="notice">No past hosted events yet.</p>
                )}
              </>
            )}
          </section>

          <section className="product-card">
            <h2>Upcoming matches</h2>
            {upcoming.length ? (
              <div className="match-list">
                {upcoming.map((match) => (
                  <div className="match-line" key={match.id}>
                    <div>
                      <strong>{match.title || match.sport}</strong>
                      <span>
                        {[match.matchDate, match.startTime, match.locationText]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    </div>
                    {match.status ? (
                      <span className="status-pill">{match.status}</span>
                    ) : null}
                  </div>
                ))}
              </div>
            ) : (
              <p className="notice">No upcoming matches yet.</p>
            )}
          </section>

          <section className="product-card">
            <h2>Recent matches</h2>
            {recent.length ? (
              <div className="match-list">
                {recent.map((match) => (
                  <div className="match-line" key={match.id}>
                    <div>
                      <strong>{match.title || match.sport}</strong>
                      <span>
                        {[match.matchDate, match.sport].filter(Boolean).join(" · ")}
                      </span>
                    </div>
                    {match.status ? (
                      <span className="status-pill">{match.status}</span>
                    ) : null}
                  </div>
                ))}
              </div>
            ) : (
              <p className="notice">No recent matches yet.</p>
            )}
          </section>

          <section className="product-card">
            <h2>Connections</h2>
            {connections.length ? (
              <div className="profile-groups">
                {connections.map((row) => (
                  <div className="group-card" key={row.connectionId}>
                    <strong>{row.partner.displayName || "Player"}</strong>
                    <span>
                      {[row.partner.city, ...(row.partner.sports || [])]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="notice">No connections yet.</p>
            )}
          </section>
        </div>

        <aside className="product-side">
          <section className="product-card">
            <h3>Bookings</h3>
            {bookings.length ? (
              <div className="match-list">
                {bookings.map((booking) => (
                  <div className="match-line" key={booking.id}>
                    <div>
                      <strong>{booking.venueName}</strong>
                      <span>
                        {[booking.sportName, booking.bookingDate, booking.startTime]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    </div>
                    <span className="status-pill">{booking.status}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="notice">No bookings yet.</p>
            )}
          </section>

          <section className="product-card">
            <h3>Notifications</h3>
            <p className="notice">
              These switches stay on this browser. They are not synced to the app.
            </p>
            <div className="account-form">
              {(
                [
                  ["matches", "Match updates"],
                  ["messages", "Messages"],
                  ["bookings", "Booking updates"],
                ] as const
              ).map(([key, label]) => (
                <label className="consent" key={key}>
                  <input
                    type="checkbox"
                    checked={prefs[key]}
                    onChange={() => toggle(key)}
                  />
                  {label}
                </label>
              ))}
            </div>
          </section>
        </aside>
      </div>
    </main>
  );
}

function EventRow({ event, hosted = false }: { event: MyEvent; hosted?: boolean }) {
  return (
    <Link
      className="match-line"
      href={`/events/${encodeURIComponent(event.id)}`}
      style={{ textDecoration: "none", color: "inherit" }}
    >
      <div>
        <strong>{event.title}</strong>
        <span>
          {[
            eventTypeLabel(event.type),
            formatEventDate(event.date),
            formatEventTime(event.startTime),
            `${event.venue}, ${event.city}`,
            hosted ? "You’re hosting" : event.myRole ? `You’re a ${event.myRole}` : null,
          ]
            .filter(Boolean)
            .join(" · ")}
        </span>
      </div>
      <span className="status-pill">{formatStatus(event.status)}</span>
    </Link>
  );
}
