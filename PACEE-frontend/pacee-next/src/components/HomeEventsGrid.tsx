"use client";

// import Link from "next/link";
// import { useEffect, useState } from "react";
// import Reveal from "@/components/Reveal";
// import { api } from "@/lib/api";
// import {
//   eventTypeLabel,
//   formatEventDate,
//   formatEventTime,
//   formatFee,
//   spotsLeft,
//   type PaceeEvent,
// } from "@/lib/events";

// type EventsResponse = {
//   events?: PaceeEvent[];
// };

// function pickFeatured(events: PaceeEvent[]): PaceeEvent | null {
//   if (!events.length) return null;
//   return (
//     events.find((e) => /mixer|tournament|challenge|league/i.test(`${e.type} ${e.title}`)) ||
//     events.find((e) => e.fee > 0) ||
//     events[0]
//   );
// }

// function coverFor(event: PaceeEvent): string | null {
//   if (/padel/i.test(`${event.sport} ${event.title}`)) {
//     return "/assets/padel-mixer-current.png";
//   }
//   return null;
// }

// function shortType(type: string): string {
//   const label = eventTypeLabel(type);
//   if (label.length <= 18) return label.toUpperCase();
//   return label
//     .split(" ")
//     .slice(0, 2)
//     .join(" ")
//     .toUpperCase();
// }

// export default function HomeEventsGrid() {
//   const [events, setEvents] = useState<PaceeEvent[]>([]);
//   const [ready, setReady] = useState(false);

//   useEffect(() => {
//     let cancelled = false;
//     void (async () => {
//       try {
//         const data = await api<EventsResponse>(
//           `/api/v1/events?${new URLSearchParams({
//             sort: "soonest",
//             limit: "8",
//             city: "Pune",
//           }).toString()}`,
//         );
//         if (cancelled) return;
//         const list = (Array.isArray(data.events) ? data.events : []).filter(
//           (e) => e.status === "open" || e.status === "full",
//         );
//         setEvents(list);
//       } catch {
//         if (!cancelled) setEvents([]);
//       } finally {
//         if (!cancelled) setReady(true);
//       }
//     })();
//     return () => {
//       cancelled = true;
//     };
//   }, []);

//   const featured = pickFeatured(events);
//   const side = featured
//     ? events.filter((e) => e.id !== featured.id).slice(0, 2)
//     : [];
//   const cover = featured ? coverFor(featured) : null;

//   if (!ready) {
//     return (
//       <div className="event-grid home-events">
//         <div className="event-large home-events-empty">
//           <p>Loading events…</p>
//         </div>
//       </div>
//     );
//   }

//   if (!featured) {
//     return (
//       <div className="event-grid home-events">
//         <div className="event-large home-events-empty">
//           <p>No open events in Pune yet.</p>
//           <Link className="btn btn-primary" href="/events">
//             Browse events
//           </Link>
//           <Link className="btn btn-ghost" href="/events/new" style={{ marginTop: 8 }}>
//             Host one
//           </Link>
//         </div>
//       </div>
//     );
//   }

//   const featuredSpots = spotsLeft(featured);
//   const timeRange = `${formatEventTime(featured.startTime)}${
//     featured.endTime ? ` – ${formatEventTime(featured.endTime)}` : ""
//   }`;

//   return (
//     <div className="event-grid home-events">
//       <Link
//         aria-label={`Open ${featured.title}`}
//         className={`event-large home-event-feature reveal visible${cover ? " with-image" : ""}`}
//         href={`/events/${featured.id}`}
//       >
//         {cover ? (
//           <img alt={featured.title} className="event-cover" src={cover} />
//         ) : null}
//         <div className="home-event-feature-top">
//           <span className="home-event-chip">{featured.sport}</span>
//           <span className="home-event-chip muted">
//             {featured.registeredCount}/{featured.capacity} registered
//           </span>
//         </div>
//         <div className="home-event-feature-body">
//           <p className="home-event-kicker">
//             {formatEventDate(featured.date)} · {featured.venue} · {featured.city}
//           </p>
//           <h3>{featured.title}</h3>
//           <p className="home-event-sub">
//             {timeRange} · {formatFee(featured.fee)} ·{" "}
//             {featuredSpots > 0 ? `${featuredSpots} spots left` : "Full"}
//           </p>
//         </div>
//       </Link>

//       <div className="event-small">
//         {side[0] ? (
//           <Link
//             className="event-mini orange home-event-mini reveal visible"
//             href={`/events/${side[0].id}`}
//             aria-label={`Open ${side[0].title}`}
//           >
//             <span className="home-event-chip light">{shortType(side[0].type)}</span>
//             <div className="home-event-mini-body">
//               <h3>{side[0].title}</h3>
//               <p>
//                 {side[0].venue} · {side[0].registeredCount}/{side[0].capacity} registered
//               </p>
//             </div>
//           </Link>
//         ) : (
//           <Reveal as="article" className="event-mini orange home-event-mini home-events-slot">
//             <div className="home-event-mini-body">
//               <h3>More events coming</h3>
//               <p>Host one on PACEE</p>
//             </div>
//           </Reveal>
//         )}

//         {side[1] ? (
//           <Link
//             className="event-mini home-event-mini reveal visible"
//             href={`/events/${side[1].id}`}
//             aria-label={`Open ${side[1].title}`}
//           >
//             <span className="home-event-chip light">{shortType(side[1].type)}</span>
//             <div className="home-event-mini-body">
//               <h3>{side[1].title}</h3>
//               <p>
//                 {side[1].venue} · {formatFee(side[1].fee)}
//               </p>
//             </div>
//           </Link>
//         ) : (
//           <Reveal as="article" className="event-mini home-event-mini home-events-slot">
//             <div className="home-event-mini-body">
//               <h3>Browse the full calendar</h3>
//               <p>
//                 <Link href="/events">Explore events</Link>
//               </p>
//             </div>
//           </Reveal>
//         )}
//       </div>
//     </div>
//   );
// }

"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import Reveal from "@/components/Reveal";
import { useLandingAutoScroll } from "@/components/useLandingAutoScroll";
import { fetchHomeEvents } from "@/lib/homeListings";
import { useLocationPreference } from "@/components/LocationProvider";
import DemoBadge from "@/components/DemoBadge";
import {
  eventTypeLabel,
  formatEventDate,
  formatEventTime,
  formatFee,
  spotsLeft,
  type PaceeEvent,
} from "@/lib/events";

const SPORT_IMAGES: Record<string, string> = {
  football: "/assets/1_football.jpeg",
  soccer: "/assets/1_football.jpeg",
  basketball: "/assets/1_basketball.jpeg",
  badminton: "/assets/1_badminton.jpeg",
  cricket: "/assets/1_cricket.jpeg",
  cycling: "/assets/1_cycle.jpeg",
  cycle: "/assets/1_cycle.jpeg",
  gym: "/assets/1_gym.jpeg",
  fitness: "/assets/1_gym.jpeg",
  pickleball: "/assets/1_pickleball.jpeg",
  running: "/assets/1_running.jpeg",
  swimming: "/assets/1_swimming.jpeg",
  "table tennis": "/assets/1_tabletennis.jpeg",
  tabletennis: "/assets/1_tabletennis.jpeg",
  tennis: "/assets/1_tennis.jpeg",
  trekking: "/assets/1_trekking.jpeg",
  volleyball: "/assets/1_volleyball.jpeg",
  yoga: "/assets/1_yoga.jpeg",
};

function normalizeSport(value: string): string {
  return value.toLowerCase().trim().replace(/[_-]/g, " ").replace(/\s+/g, " ");
}

function coverFor(event: PaceeEvent): string | null {
  if (/padel/i.test(`${event.sport} ${event.title}`)) {
    return "/assets/padel-mixer-current.png";
  }

  const sport = normalizeSport(event.sport || "");
  return SPORT_IMAGES[sport] || SPORT_IMAGES[sport.replace(/\s/g, "")] || null;
}

function pickFeatured(events: PaceeEvent[]): PaceeEvent | null {
  if (!events.length) return null;

  return (
    events.find((e) =>
      /mixer|tournament|challenge|league/i.test(`${e.type} ${e.title}`),
    ) ||
    events.find((e) => e.fee > 0) ||
    events[0]
  );
}

function shortType(type: string): string {
  const label = eventTypeLabel(type);

  if (label.length <= 18) return label.toUpperCase();

  return label.split(" ").slice(0, 2).join(" ").toUpperCase();
}

export default function HomeEventsGrid() {
  const { city } = useLocationPreference();
  const [events, setEvents] = useState<PaceeEvent[]>([]);
  const [ready, setReady] = useState(false);
  const carouselRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const list = await fetchHomeEvents(city, 8);

        if (cancelled) return;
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

  const featured = pickFeatured(events);
  useLandingAutoScroll(
    carouselRef,
    ".home-event-feature, .home-event-mini",
    featured ? 3 : 0,
  );

  const side = featured
    ? events.filter((e) => e.id !== featured.id).slice(0, 2)
    : [];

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
          <p>No open events {city ? `in ${city}` : "across cities"} yet.</p>
          <Link className="btn btn-primary" href="/events">
            Browse events
          </Link>
          <Link
            className="btn btn-ghost"
            href="/events/new"
            style={{ marginTop: 8 }}
          >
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

  const featuredCover = coverFor(featured);
  const sideCovers = side.map(coverFor);

  return (
    <div
      ref={carouselRef}
      className="event-grid home-events landing-carousel"
      role="region"
      aria-label="Explore upcoming events"
      aria-roledescription="carousel"
      tabIndex={0}
      data-landing-carousel
    >
      {/* Featured event */}
      <Link
        aria-label={`Open ${featured.title}`}
        href={`/events/${featured.id}`}
        className={`event-large home-event-feature reveal visible${featuredCover ? " with-image" : ""}`}
        style={{
          position: "relative",
          overflow: "hidden",
          color: featuredCover ? "#fff" : undefined,
        }}
      >
        {featuredCover ? (
          <Image
            className="home-event-cover"
            src={featuredCover}
            alt=""
            fill
            sizes="(max-width: 980px) 100vw, 65vw"
          />
        ) : null}
        {featured.title.startsWith("PACEE Demo ") ? <DemoBadge /> : null}
        <div className="home-event-feature-top">
          <span className="home-event-chip">{featured.sport}</span>
          <span className="home-event-chip muted">
            {featured.registeredCount}/{featured.capacity} registered
          </span>
        </div>

        <div className="home-event-feature-body">
          <p className="home-event-kicker">
            {formatEventDate(featured.date)} · {featured.venue} ·{" "}
            {featured.city}
          </p>

          <h3>{featured.title}</h3>

          <p className="home-event-sub">
            {timeRange} · {formatFee(featured.fee)} ·{" "}
            {featuredSpots > 0 ? `${featuredSpots} spots left` : "Full"}
          </p>
        </div>
      </Link>

      <div className="event-small">
        {/* Second event card */}
        {side[0] ? (
          <Link
            className={`event-mini home-event-mini reveal visible${sideCovers[0] ? " with-image" : ""}`}
            href={`/events/${side[0].id}`}
            aria-label={`Open ${side[0].title}`}
            style={{
              position: "relative",
              overflow: "hidden",
              isolation: "isolate",
              color: sideCovers[0] ? "#fff" : undefined,
            }}
          >
            {sideCovers[0] ? (
              <Image
                className="home-event-cover"
                src={sideCovers[0]}
                alt=""
                fill
                sizes="(max-width: 680px) 100vw, (max-width: 980px) 50vw, 35vw"
              />
            ) : null}
            {side[0].title.startsWith("PACEE Demo ") ? <DemoBadge /> : null}
            <span className="home-event-chip light">
              {shortType(side[0].type)}
            </span>

            <div className="home-event-mini-body">
              <h3>{side[0].title}</h3>
              <p>
                {side[0].venue} · {side[0].registeredCount}/
                {side[0].capacity} registered
              </p>
            </div>
          </Link>
        ) : (
          <Reveal
            as="article"
            className="event-mini orange home-event-mini home-events-slot"
          >
            <div className="home-event-mini-body">
              <h3>More events coming</h3>
              <p>Host one on PACEE</p>
            </div>
          </Reveal>
        )}

        {/* Third event, or full-card calendar link */}
        {side[1] ? (
          <Link
            className={`event-mini home-event-mini reveal visible${sideCovers[1] ? " with-image" : ""}`}
            href={`/events/${side[1].id}`}
            aria-label={`Open ${side[1].title}`}
            style={{
              position: "relative",
              overflow: "hidden",
              isolation: "isolate",
              color: sideCovers[1] ? "#fff" : undefined,
            }}
          >
            {sideCovers[1] ? (
              <Image
                className="home-event-cover"
                src={sideCovers[1]}
                alt=""
                fill
                sizes="(max-width: 680px) 100vw, (max-width: 980px) 50vw, 35vw"
              />
            ) : null}
            {side[1].title.startsWith("PACEE Demo ") ? <DemoBadge /> : null}
            <span className="home-event-chip light">
              {shortType(side[1].type)}
            </span>

            <div className="home-event-mini-body">
              <h3>{side[1].title}</h3>
              <p>
                {side[1].venue} · {formatFee(side[1].fee)}
              </p>
            </div>
          </Link>
        ) : (
          <Link
            href="/events"
            aria-label="Browse the full events calendar"
            className="event-mini home-event-mini home-events-slot"
            style={{
              backgroundImage: `
                linear-gradient(
                  135deg,
                  rgba(255, 69, 0, .88) 0%,
                  rgba(190, 48, 5, .72) 38%,
                  rgba(22, 22, 22, .94) 100%
                ),
                url("/assets/1_basketball.jpeg")
              `,
              backgroundSize: "cover",
              backgroundPosition: "center",
              backgroundRepeat: "no-repeat",
              color: "#fff",
              textDecoration: "none",
              position: "relative",
              overflow: "hidden",
              display: "flex",
              alignItems: "flex-end",
              cursor: "pointer",
            }}
          >
            <div
              className="home-event-mini-body"
              style={{
                position: "relative",
                zIndex: 1,
                width: "100%",
                padding: "24px",
              }}
            >
              <span
                style={{
                  display: "inline-block",
                  fontSize: 11,
                  fontWeight: 800,
                  letterSpacing: "1.8px",
                  textTransform: "uppercase",
                  marginBottom: 12,
                  color: "rgba(255,255,255,.78)",
                }}
              >
                Find your next game
              </span>

              <h3
                style={{
                  color: "#fff",
                  fontSize: "clamp(22px, 2vw, 30px)",
                  lineHeight: 1.1,
                  margin: "0 0 12px",
                  maxWidth: 280,
                }}
              >
                Your next game is waiting.
              </h3>

              <p
                style={{
                  color: "#fff",
                  fontSize: 13,
                  fontWeight: 700,
                  margin: 0,
                }}
              >
                Explore all events <span aria-hidden="true">↗</span>
              </p>
            </div>
          </Link>
        )}
      </div>
    </div>
  );
}
