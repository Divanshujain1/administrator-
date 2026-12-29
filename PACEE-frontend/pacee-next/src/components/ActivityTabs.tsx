
"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { api } from "@/lib/api";
import { getAuthToken } from "@/lib/auth";
import { fetchHomeEvents, fetchHomeVenues } from "@/lib/homeListings";
import {
  formatEventDate,
  formatEventTime,
  spotsLeft,
  type PaceeEvent,
} from "@/lib/events";
import { venueSportLabel, type Venue } from "@/lib/venues";
import { getSportImage } from "@/lib/sportImages";
import { useLandingAutoScroll } from "@/components/useLandingAutoScroll";
import DemoBadge from "@/components/DemoBadge";
import { useLocationPreference } from "@/components/LocationProvider";
import styles from "./ActivityTabs.module.css";

type TabId = "games" | "communities" | "events" | "venues";

type ActivityItem = {
  id: string;
  isDemo?: boolean;
  tone: "" | "orange" | "green" | "light";
  tag: string;
  title: string;
  meta: string;
  foot: string;
  action: string;
  href: string;
  imageUrl?: string | null;
};

function venueTypeLabel(type: string | null | undefined): string {
  const value = (type || "").toLowerCase();

  if (value === "indoor") return "Indoor";
  if (value === "outdoor") return "Outdoor";
  if (value === "both") return "Indoor & outdoor";

  return "Venue";
}

type MatchFeedItem = {
  id: string;
  title: string;
  sport: string;
  matchDate: string;
  startTime: string;
  maxPlayers: number;
  currentPlayers: number;
  skillLevel: string;
  locationText: string | null;
  status: string;
};

type GroupItem = {
  id: string;
  name: string;
  sportName?: string | null;
  memberCount?: number | null;
};

const tabs = [
  { id: "games" as const, label: "Games" },
  { id: "communities" as const, label: "Communities" },
  { id: "events" as const, label: "Events" },
  { id: "venues" as const, label: "Venues" },
];

const TONES: ActivityItem["tone"][] = [
  "orange",
  "green",
  "light",
  "",
];

const SPORT_IMAGES: Record<string, string> = {
  badminton: "/assets/sports/badminton.jpg",
  basketball: "/assets/sports/basketball.jpg",
  cricket: "/assets/sports/cricket.jpg",
  cycle: "/assets/sports/cycling.jpg",
  cycling: "/assets/sports/cycling.jpg",
  football: "/assets/sports/football.jpg",
  gym: "/assets/sports/gym.jpg",
  padel: "/assets/sports/padel.jpg",
  pickleball: "/assets/sports/pickleball.jpg",
  running: "/assets/sports/running.jpg",
  soccer: "/assets/sports/football.jpg",
  swimming: "/assets/sports/swimming.jpg",
  tabletennis: "/assets/sports/table-tennis.jpg",
  "table tennis": "/assets/sports/table-tennis.jpg",
  tennis: "/assets/sports/tennis.jpg",
  trekking: "/assets/sports/trekking.jpg",
  volleyball: "/assets/sports/volleyball.jpg",
  yoga: "/assets/sports/yoga.jpg",
};

function sportImage(sport: string | null | undefined, title = "", index = 0): string {
  const normalized = (sport || "")
    .toLowerCase()
    .trim()
    .replace(/[_-]/g, " ")
    .replace(/\s+/g, " ");

  return (
    SPORT_IMAGES[normalized] ||
    SPORT_IMAGES[normalized.replace(/\s/g, "")] ||
    getSportImage(sport, title, index)
  );
}

function dayTag(date: string): string {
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

  return formatEventDate(date);
}

function mapEvent(event: PaceeEvent, index: number): ActivityItem {
  const left = spotsLeft(event);

  return {
    id: event.id,
    isDemo: event.title.startsWith("PACEE Demo "),
    tone: TONES[index % TONES.length],
    tag: dayTag(event.date),
    title: `${event.title} · ${event.venue}`,
    meta: [
      formatEventTime(event.startTime),
      event.skillLevel,
      event.city,
    ]
      .filter(Boolean)
      .join(" · "),
    foot:
      left > 0
        ? `${event.registeredCount} / ${event.capacity} joined`
        : "Full",
    action: left > 0 ? "View event" : "Full",
    href: `/events/${event.id}`,
    imageUrl: sportImage(event.sport),
  };
}

function mapMatch(match: MatchFeedItem, index: number): ActivityItem {
  const left = Math.max(
    0,
    match.maxPlayers - match.currentPlayers,
  );

  return {
    id: match.id,
    tone: TONES[index % TONES.length],
    tag: dayTag(match.matchDate),
    title: `${match.title} · ${match.locationText || match.sport}`,
    meta: [
      formatEventTime(match.startTime),
      match.skillLevel,
      match.sport,
    ]
      .filter(Boolean)
      .join(" · "),
    foot:
      left > 0
        ? `${match.currentPlayers} / ${match.maxPlayers} joined`
        : "Full",
    action: left > 0 ? "Join game" : "Full",
    href: `/play/${match.id}`,
    imageUrl: sportImage(match.sport),
  };
}

function mapVenue(venue: Venue, index: number): ActivityItem {
  const sports = venueSportLabel(venue);

  const price =
    venue.price != null && venue.price > 0
      ? `From ₹${venue.price.toLocaleString("en-IN")}/hr`
      : "See pricing";

  const primarySport =
    sports.split(",")[0]?.trim() || "Venue";

  const imageUrl =
    Array.isArray(venue.images) && venue.images[0]
      ? venue.images[0]
      : sportImage(primarySport, venue.name, index);

  return {
    id: String(venue.id),
    isDemo: venue.name.startsWith("PACEE Demo "),
    tone: "",
    tag: primarySport.toUpperCase(),
    title: `${venue.name}${venue.city ? ` · ${venue.city}` : ""}`,
    meta: [
      sports,
      venueTypeLabel(venue.venueType),
      venue.rating != null && venue.rating > 0 ? `${venue.rating.toFixed(1)} / 5` : null,
      venue.distance != null
        ? `${venue.distance.toFixed(1)} km`
        : null,
    ]
      .filter(Boolean)
      .join(" · "),
    foot: price,
    action: "View venue",
    href: `/venues/${encodeURIComponent(String(venue.id))}`,
    imageUrl,
  };
}

function mapGroup(group: GroupItem, index: number): ActivityItem {
  const members =
    group.memberCount != null
      ? `${group.memberCount} members`
      : "Squad";

  return {
    id: group.id,
    tone: TONES[index % TONES.length],
    tag: "Squad",
    title: group.name,
    meta: [
      group.sportName,
      members,
    ]
      .filter(Boolean)
      .join(" · "),
    foot: members,
    action: "View squad",
    href: "/groups",
    imageUrl: sportImage(group.sportName),
  };
}

function Card({ item }: { item: ActivityItem }) {
  const hasImage = Boolean(item.imageUrl);
  const isLocalImage =
    item.imageUrl?.startsWith("/assets/") ?? false;

  return (
    <Link
      className="activity-card reveal visible"
      href={item.href}
    >
      <div
        className={`activity-visual ${
          hasImage ? "has-photo" : item.tone
        }`}
        style={
          hasImage && !isLocalImage
            ? {
                backgroundImage: `url(${item.imageUrl})`,
                backgroundSize: "cover",
                backgroundPosition: "center",
              }
            : undefined
        }
      >
        {hasImage && isLocalImage ? (
          <Image
            className="activity-photo"
            src={item.imageUrl!}
            alt=""
            fill
            sizes="(max-width: 680px) 100vw, (max-width: 980px) 50vw, 25vw"
          />
        ) : null}

        {hasImage ? null : <div className="field-lines" />}

        {item.isDemo ? <DemoBadge /> : null}

        <span className="visual-tag">{item.tag}</span>
      </div>

      <h3>{item.title}</h3>

      <div className="meta">{item.meta}</div>

      <div className="card-foot">
        <span className="spots">{item.foot}</span>
        <span>{item.action}</span>
      </div>
    </Link>
  );
}

function EmptyTab({
  message,
  href,
  cta,
}: {
  message: string;
  href: string;
  cta: string;
}) {
  return (
    <div className="activity-empty">
      <div className="activity-empty-mark" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none">
          <circle cx="10.8" cy="10.8" r="6.8" />
          <path d="m16 16 4.2 4.2M10.8 7.8v6M7.8 10.8h6" />
        </svg>
      </div>
      <div className="activity-empty-copy">
        <strong>A little quiet here.</strong>
        <p>{message}</p>
      </div>

      <Link className="btn btn-primary" href={href}>
        {cta}
      </Link>
    </div>
  );
}

export default function ActivityTabs({
  children,
}: {
  children: ReactNode;
}) {
  const { city } = useLocationPreference();
  const [tab, setTab] = useState<TabId>("events");
  const [ready, setReady] = useState(false);

  const [games, setGames] = useState<ActivityItem[]>([]);
  const [communities, setCommunities] = useState<ActivityItem[]>([]);
  const [events, setEvents] = useState<ActivityItem[]>([]);
  const [venues, setVenues] = useState<ActivityItem[]>([]);

  const carouselRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      // Fetch Events
      const eventsPromise = fetchHomeEvents(city, 8)
        .then((list) => list.slice(0, 4).map(mapEvent))
        .catch(() => [] as ActivityItem[]);

      // Fetch Venues
      const venuesPromise = fetchHomeVenues(city)
        .then((list) =>
          list.slice(0, 4).map((venue, index) =>
            mapVenue(venue, index),
          ),
        )
        .catch(() => [] as ActivityItem[]);

      // Get authentication token
      const token = await getAuthToken();

      // Fetch real Games from Matches API
      const gamesPromise = (async () => {
        if (!token) return [] as ActivityItem[];

        try {
          const matchParams = new URLSearchParams({ page: "1", limit: "4" });
          if (city) matchParams.set("city", city);
          const data = await api<{
            matches?: MatchFeedItem[];
          }>(`/api/v1/matches/feed?${matchParams.toString()}`, {
            token,
          });

          return (Array.isArray(data.matches) ? data.matches : [])
            .filter(
              (match) =>
                match.status === "open" ||
                match.status === "full",
            )
            .slice(0, 4)
            .map(mapMatch);
        } catch {
          return [] as ActivityItem[];
        }
      })();

      // Fetch real Communities from Groups API
      const communitiesPromise = (async () => {
        if (!token) return [] as ActivityItem[];

        try {
          const data = await api<{
            groups?: GroupItem[];
          }>("/api/v1/groups/mine", {
            token,
          });

          return (Array.isArray(data.groups) ? data.groups : [])
            .slice(0, 4)
            .map(mapGroup);
        } catch {
          return [] as ActivityItem[];
        }
      })();

      // Wait for all API requests
      const [
        liveEvents,
        liveVenues,
        liveGames,
        liveCommunities,
      ] = await Promise.all([
        eventsPromise,
        venuesPromise,
        gamesPromise,
        communitiesPromise,
      ]);

      if (cancelled) return;

      // Display only real API data
      setEvents(liveEvents);
      setVenues(liveVenues);
      setGames(liveGames);
      setCommunities(liveCommunities);

      setReady(true);
    })().catch(() => {
      if (cancelled) return;

      setEvents([]);
      setVenues([]);
      setGames([]);
      setCommunities([]);
      setReady(true);
    });

    return () => {
      cancelled = true;
    };
  }, [city]);

  const itemsByTab: Record<TabId, ActivityItem[]> = {
    games,
    communities,
    events,
    venues,
  };

  const emptyByTab: Record<
    TabId,
    { message: string; href: string; cta: string }
  > = {
    games: {
      message: "No open games near you yet.",
      href: "/play",
      cta: "Find a game",
    },
    communities: {
      message: "Join or create a squad to see communities here.",
      href: "/communities",
      cta: "Explore communities",
    },
    events: {
      message: `No open events ${city ? `in ${city}` : "across cities"} yet.`,
      href: "/events",
      cta: "Browse events",
    },
    venues: {
      message: `No venues listed ${city ? `for ${city}` : "across cities"} yet.`,
      href: "/venues",
      cta: "Browse venues",
    },
  };

  const items = itemsByTab[tab];

  useLandingAutoScroll(
    carouselRef,
    ":scope > a.activity-card",
    items.length,
    tab,
  );

  return (
    <>
      <div className="live-head">
        {children}

        <div className="tabs reveal visible" role="group" aria-label="Browse nearby activity">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`tab${
                tab === item.id ? " active" : ""
              }`}
              data-tab={item.id}
              aria-pressed={tab === item.id}
              onClick={() => setTab(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div
        ref={carouselRef}
        className="activity-grid landing-carousel"
        id="activityGrid"
        role="region"
        aria-label="Happening around you"
        aria-roledescription="carousel"
        aria-busy={!ready}
        tabIndex={0}
        data-landing-carousel
      >
        {!ready ? (
          Array.from({ length: 4 }, (_, index) => (
            <div className={styles.skeletonCard} key={`activity-skeleton-${index}`} aria-hidden="true">
              <div className={styles.skeletonMedia} />
              <div className={`${styles.skeletonLine} ${styles.skeletonTitle}`} />
              <div className={`${styles.skeletonLine} ${styles.skeletonMeta}`} />
              <div className={styles.skeletonFooter}>
                <div className={`${styles.skeletonLine} ${styles.skeletonShort}`} />
                <div className={`${styles.skeletonLine} ${styles.skeletonAction}`} />
              </div>
            </div>
          ))
        ) : null}

        {ready && items.length === 0 ? (
          <EmptyTab {...emptyByTab[tab]} />
        ) : null}

        {ready
          ? items.map((item) => (
              <Card
                key={`${tab}-${item.id}`}
                item={item}
              />
            ))
          : null}
      </div>
    </>
  );
}
