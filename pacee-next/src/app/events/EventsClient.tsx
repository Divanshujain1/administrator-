
"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type TouchEvent,
} from "react";
import Link from "next/link";
import { useAuth } from "@/components/AuthProvider";
import FilterDropdown from "@/components/FilterDropdown";
import Loader from "@/components/ui/Loader";
import { api } from "@/lib/api";
import { getAuthToken } from "@/lib/auth";
import {
  EVENT_TYPE_LABELS,
  EVENT_TYPES,
  type EventTypeId,
  formatEventDate,
  formatEventTime,
  formatFee,
  formatStatus,
  spotsLeft,
} from "@/lib/events";
import {
  DEFAULT_CITY,
  formatDistanceKm,
  readStoredCity,
  requestBrowserCoords,
  type Coords,
} from "@/lib/location";

type ApiEvent = {
  id: string;
  title: string;
  type: EventTypeId;
  sport: string;
  city: string;
  venue: string;
  date: string;
  startTime: string;
  endTime: string;
  capacity: number;
  registeredCount: number;
  fee: number;
  description: string;
  status: "open" | "full" | "closed" | "cancelled";
  visibility: string;
  organizer?: string | null;
  skillLevel?: string | null;
  distanceKm?: number | null;
  myRole?: "player" | "viewer" | null;
  myPaymentStatus?: string | null;
};

type EventsResponse = {
  events: ApiEvent[];
  openTotal?: number;
  pagination: {
    page: number;
    limit: number;
    total: number;
    hasMore: boolean;
  };
};

const FILTERS = [
  { label: "All types", value: "all" as const },
  ...EVENT_TYPES.map((type) => ({
    label: EVENT_TYPE_LABELS[type],
    value: type,
  })),
];

type FilterValue = (typeof FILTERS)[number]["value"];

function statusClass(status: ApiEvent["status"]): string {
  if (status === "open") return "is-open";
  if (status === "full") return "is-full";
  return "is-closed";
}

export default function EventsClient() {
  const { user } = useAuth();
  const [events, setEvents] = useState<ApiEvent[]>([]);
  const [activeFilter, setActiveFilter] = useState<FilterValue>("all");
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [openTotal, setOpenTotal] = useState<number | null>(null);
  const [listTotal, setListTotal] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [loadMoreError, setLoadMoreError] = useState("");
  const [coords, setCoords] = useState<Coords | null>(null);
  const [city, setCity] = useState(DEFAULT_CITY);
  const [locationNote, setLocationNote] = useState("");

  const loadMoreRef = useRef<HTMLDivElement | null>(null);
  const loadingMoreRef = useRef(false);
  const touchStartY = useRef<number | null>(null);
  const coordsRef = useRef<Coords | null>(null);
  const cityRef = useRef(DEFAULT_CITY);

  useEffect(() => {
    const stored = readStoredCity();
    if (stored) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- Hydrate city from local storage once on mount.
      setCity(stored);
      cityRef.current = stored;
    }

    let cancelled = false;
    void (async () => {
      const result = await requestBrowserCoords();
      if (cancelled) return;
      if (result.status === "granted" && result.coords) {
        setCoords(result.coords);
        coordsRef.current = result.coords;
        setLocationNote("Nearest first from your location");
      } else {
        setLocationNote(`Showing ${cityRef.current} by date`);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const loadEvents = useCallback(
    async (requestedPage: number, append = false) => {
      if (append && loadingMoreRef.current) return;

      if (append) {
        loadingMoreRef.current = true;
        setLoadingMore(true);
        setLoadMoreError("");
      } else {
        setLoading(true);
        setError("");
        setLoadMoreError("");
      }

      try {
        const token = await getAuthToken();
        const params = new URLSearchParams({
          page: String(requestedPage),
          limit: "10",
        });

        if (activeFilter !== "all") {
          params.set("type", activeFilter);
        }

        const currentCoords = coordsRef.current;
        if (currentCoords) {
          params.set("sort", "nearest");
          params.set("lat", String(currentCoords.lat));
          params.set("lng", String(currentCoords.lng));
        } else {
          params.set("sort", "soonest");
          params.set("city", cityRef.current);
        }

        const data = await api<EventsResponse>(
          `/api/v1/events?${params.toString()}`,
          token ? { token } : {},
        );

        const fetched = Array.isArray(data.events) ? data.events : [];

        setEvents((current) => {
          if (!append) return fetched;
          const existingIds = new Set(current.map((event) => event.id));
          return [
            ...current,
            ...fetched.filter((event) => !existingIds.has(event.id)),
          ];
        });

        if (!append) {
          const total =
            typeof data.pagination?.total === "number"
              ? data.pagination.total
              : null;
          const open =
            typeof data.openTotal === "number" ? data.openTotal : total;
          setListTotal(total);
          setOpenTotal(open);
        }

        setHasMore(fetched.length > 0 && Boolean(data.pagination?.hasMore));
        setPage(data.pagination?.page ?? requestedPage);
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Failed to load events. Please try again.";

        if (append) {
          setLoadMoreError(message);
        } else {
          setError(message);
          setEvents([]);
          setHasMore(false);
          setOpenTotal(null);
          setListTotal(null);
        }
      } finally {
        setLoading(false);
        if (append) {
          loadingMoreRef.current = false;
          setLoadingMore(false);
        }
      }
    },
    [activeFilter],
  );

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Kick off the async events fetch when filters/location change.
    void loadEvents(1);
  }, [loadEvents, coords, city]);

  useEffect(() => {
    const sentinel = loadMoreRef.current;
    if (!sentinel || !hasMore || loading || error) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !loadingMoreRef.current) {
          void loadEvents(page + 1, true);
        }
      },
      { root: null, rootMargin: "300px 0px", threshold: 0 },
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMore, loading, error, page, loadEvents]);

  const handleRefreshTouchStart = (event: TouchEvent<HTMLElement>) => {
    touchStartY.current =
      window.scrollY <= 0 && event.touches.length > 0
        ? event.touches[0].clientY
        : null;
  };

  const handleRefreshTouchEnd = async (event: TouchEvent<HTMLElement>) => {
    const startY = touchStartY.current;
    touchStartY.current = null;
    if (startY === null || loading || isRefreshing) return;

    const endY = event.changedTouches[0]?.clientY;
    if (endY !== undefined && endY - startY > 80 && window.scrollY <= 0) {
      setIsRefreshing(true);
      try {
        await loadEvents(1);
      } finally {
        setIsRefreshing(false);
      }
    }
  };

  const visibleEvents = useMemo(() => events, [events]);
  const resultLabel = loading
    ? "Loading…"
    : listTotal != null
      ? `${listTotal} event${listTotal === 1 ? "" : "s"}`
      : `${visibleEvents.length}${hasMore ? "+" : ""} event${visibleEvents.length === 1 ? "" : "s"}`;

  return (
    <main className="events-page">
      <section className="page-hero events-hero">
        <div className="container">
          <div className="events-hero-grid">
            <div className="events-hero-copy">
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  flexWrap: "wrap",
                  marginBottom: 18,
                }}
              >
                <div className="eyebrow">PACEE Events</div>
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 8,
                    padding: "9px 16px",
                    borderRadius: 999,
                    background: "#fff0cc",
                    border: "1px solid #e8bd68",
                    color: "#805000",
                    fontSize: 12,
                    fontWeight: 900,
                    letterSpacing: "0.09em",
                    textTransform: "uppercase",
                    boxShadow: "0 4px 14px rgba(138, 87, 0, 0.16)",
                  }}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      width: 9,
                      height: 9,
                      borderRadius: "50%",
                      background: "#d89520",
                      boxShadow: "0 0 0 3px rgba(216, 149, 32, 0.18)",
                    }}
                  />
                  Coming Soon
                </span>
              </div>
              <h1 style={{ marginTop: 0 }}>Something worth showing up for.</h1>
              <p className="subhead">
                Tournaments, social sessions, open days and community events — with the information
                you need before you commit.
              </p>

              <div className="events-hero-actions">
                {user ? (
                  <Link className="btn btn-primary" href="/events/new">
                    Host an event
                  </Link>
                ) : (
                  <Link className="btn btn-primary" href="/signin">
                    Sign in to host
                  </Link>
                )}
                <Link className="btn events-outline-btn" href="/profile#hosted-events">
                  My events
                </Link>
                <Link className="btn events-outline-btn" href="/venues">
                  Find a venue
                </Link>
              </div>
            </div>

            <aside className="events-hero-panel" aria-label="Events snapshot">
              <div className="events-hero-panel-label">This week</div>
              <div className="events-hero-panel-row">
                <span>Open events</span>
                <strong>
                  {loading ? "…" : openTotal != null ? openTotal : "—"}
                </strong>
              </div>
              <div className="events-hero-panel-row">
                <span>Sort</span>
                <strong>{coords ? "Nearest" : city}</strong>
              </div>
            </aside>
          </div>
        </div>
      </section>

      <section
        className="section events-browse"
        onTouchStart={handleRefreshTouchStart}
        onTouchEnd={(event) => void handleRefreshTouchEnd(event)}
      >
        <div className="container">
          <div className="events-toolbar">
            <div className="events-toolbar-main">
              <FilterDropdown
                label="Type"
                options={FILTERS.map((filter) => ({
                  label: filter.label,
                  value: filter.value,
                }))}
                value={activeFilter}
                onChange={(value) => setActiveFilter(value as FilterValue)}
              />
              <p className="events-toolbar-meta">
                <span>{resultLabel}</span>
                {locationNote ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{locationNote}</span>
                  </>
                ) : null}
              </p>
            </div>
          </div>

          {isRefreshing ? (
            <Loader variant="inline" label="Refreshing events..." />
          ) : null}

          {loading ? (
  <div className="events-empty">
    <Loader variant="section" label="Finding events near you..." />
  </div>
) : error ? (
            <div className="events-empty" role="alert">
              <h3>Unable to load events</h3>
              <p>{error}</p>
              <button type="button" className="btn btn-primary" onClick={() => void loadEvents(1)}>
                Try again
              </button>
            </div>
          ) : visibleEvents.length === 0 ? (
            <div className="events-empty">
              <h3>No events in this category yet</h3>
              <p>Host one for your city, or try another type.</p>
              {user ? (
                <Link className="btn btn-primary" href="/events/new">
                  Host an event
                </Link>
              ) : (
                <Link className="btn btn-primary" href="/signin">
                  Sign in to host
                </Link>
              )}
            </div>
          ) : (
            <>
              <div className="events-list">
                {visibleEvents.map((event) => {
                  const openSpots = spotsLeft(event);
                  const distanceLabel = formatDistanceKm(event.distanceKm);

                  const alreadyJoined =
                    event.myRole === "player" || event.myRole === "viewer";

                  const unavailable =
                    event.status === "closed" ||
                    event.status === "cancelled" ||
                    event.status === "full" ||
                    openSpots === 0;

                  const ctaLabel = alreadyJoined
                    ? "View"
                    : unavailable
                      ? "View event"
                      : "View & join";

                  return (
                    <Link
                      key={event.id}
                      className="events-browse-card"
                      href={`/events/${encodeURIComponent(event.id)}`}
                    >
                      <div className="events-browse-card-top">
                        <div className="events-browse-card-tags">
                          <span className="events-browse-sport">{event.sport}</span>
                          <span className="events-browse-type">
                            {EVENT_TYPE_LABELS[event.type] || event.type}
                          </span>
                        </div>
                        <span
                          className={`events-browse-status ${statusClass(event.status)}`}
                        >
                          {formatStatus(
                            event.status === "cancelled" ? "closed" : event.status,
                          )}
                        </span>
                      </div>

                      <h2 className="events-browse-title">{event.title}</h2>

                      <dl className="events-browse-meta">
                        <div>
                          <dt>When</dt>
                          <dd>
                            {formatEventDate(event.date)}
                            <span>
                              {formatEventTime(event.startTime)} –{" "}
                              {formatEventTime(event.endTime)}
                            </span>
                          </dd>
                        </div>
                        <div>
                          <dt>Where</dt>
                          <dd>
                            {event.venue}, {event.city}
                            {distanceLabel ? (
                              <span>{distanceLabel}</span>
                            ) : null}
                          </dd>
                        </div>
                        <div>
                          <dt>Spots</dt>
                          <dd>
                            {event.registeredCount}/{event.capacity}
                            {unavailable
                              ? " · Full"
                              : openSpots > 0
                                ? ` · ${openSpots} left`
                                : null}
                          </dd>
                        </div>
                        <div>
                          <dt>Fee</dt>
                          <dd>{formatFee(event.fee)}</dd>
                        </div>
                      </dl>

                      <span className="btn events-outline-btn events-browse-cta">
                        {ctaLabel}
                      </span>
                    </Link>
                  );
                })}
              </div>

              {hasMore ? (
                <div ref={loadMoreRef} aria-hidden="true" className="events-load-sentinel" />
              ) : null}

              {hasMore ? (
                <div className="events-load-more">
                  {loadMoreError ? (
                    <div className="events-empty" role="alert">
                      <h3>Could not load more</h3>
                      <p>{loadMoreError}</p>
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => void loadEvents(page + 1, true)}
                      >
                        Try again
                      </button>
                    </div>
                  ) : null}
                  <button
                    type="button"
                    className="btn btn-ghost"
                    disabled={loadingMore}
                    onClick={() => void loadEvents(page + 1, true)}
                  >
                    {loadingMore ? (
                      <Loader variant="button" label="Loading..." />
                    ) : (
                      "Load more"
                    )}
                  </button>
                </div>
              ) : null}

              {!hasMore && events.length > 0 ? (
                <p className="events-end-note">That’s everything for now.</p>
              ) : null}
            </>
          )}
        </div>
      </section>
    </main>
  );
}
