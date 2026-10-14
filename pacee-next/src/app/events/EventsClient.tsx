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
};

type EventsResponse = {
  events: ApiEvent[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    hasMore: boolean;
  };
};

const FILTERS = [
  { label: "All", value: "all" as const },
  ...EVENT_TYPES.map((type) => ({
    label: EVENT_TYPE_LABELS[type],
    value: type,
  })),
];

type FilterValue = (typeof FILTERS)[number]["value"];

const BRAND_ORANGE = "#FA4402";
const DARK = "#171715";
const DARK_GREEN = "#173E32";
const WHITE = "#FFFFFF";
const MUTED = "rgba(255,255,255,0.68)";
const BORDER = "rgba(255,255,255,0.12)";

const buttonStyle = {
  minHeight: 42,
  padding: "10px 17px",
  borderRadius: 999,
  fontSize: 13,
  fontWeight: 600,
  lineHeight: 1.3,
  cursor: "pointer",
} as const;

const messageStyle = {
  padding: "14px 17px",
  margin: "18px 0",
  borderRadius: 10,
  backgroundColor: "#20201D",
  border: `1px solid ${BORDER}`,
  color: WHITE,
  fontSize: 14,
  lineHeight: 1.6,
};

const badgeStyle = {
  display: "inline-flex",
  alignItems: "center",
  alignSelf: "flex-start",
  width: "fit-content",
  maxWidth: "100%",
  padding: "7px 11px",
  borderRadius: 6,
  backgroundColor: BRAND_ORANGE,
  color: WHITE,
  fontSize: 10,
  fontWeight: 800,
  lineHeight: 1.3,
  letterSpacing: "0.06em",
  textTransform: "uppercase" as const,
  position: "relative" as const,
  zIndex: 2,
};

export default function EventsClient() {
  const { user } = useAuth();
  const [events, setEvents] = useState<ApiEvent[]>([]);
  const [activeFilter, setActiveFilter] = useState<FilterValue>("all");
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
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
        setLocationNote("Sorted by distance from your location.");
      } else {
        setLocationNote(
          `Location unavailable — showing ${cityRef.current} events by date.`,
        );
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

  return (
    <main style={{ overflow: "hidden" }}>
      <section className="page-hero">
        <div className="container">
          <div className="eyebrow">PACEE Events</div>
          <h1>Something worth showing up for.</h1>
          <p className="subhead">
            Tournaments, social sessions, open days and community events —
            with the information you need before you commit.
          </p>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 10,
              marginTop: 20,
              alignItems: "center",
            }}
          >
            {user ? (
              <Link
                href="/events/new"
                style={{
                  ...buttonStyle,
                  display: "inline-flex",
                  alignItems: "center",
                  textDecoration: "none",
                  color: WHITE,
                  backgroundColor: BRAND_ORANGE,
                  border: `1px solid ${BRAND_ORANGE}`,
                }}
              >
                Host an event
              </Link>
            ) : (
              <Link
                href="/signin"
                style={{
                  ...buttonStyle,
                  display: "inline-flex",
                  alignItems: "center",
                  textDecoration: "none",
                  color: WHITE,
                  backgroundColor: DARK,
                  border: `1px solid rgba(255,255,255,0.18)`,
                }}
              >
                Sign in to host
              </Link>
            )}
            <Link
              href="/my-activity#events"
              style={{
                ...buttonStyle,
                display: "inline-flex",
                alignItems: "center",
                textDecoration: "none",
                color: WHITE,
                backgroundColor: "transparent",
                border: `1px solid rgba(255,255,255,0.18)`,
              }}
            >
              My events
            </Link>
          </div>

          <div
            role="group"
            aria-label="Filter events by type"
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 10,
              marginTop: 24,
            }}
          >
            {FILTERS.map((filter) => {
              const selected = activeFilter === filter.value;
              return (
                <button
                  key={filter.value}
                  type="button"
                  onClick={() => setActiveFilter(filter.value)}
                  aria-pressed={selected}
                  style={{
                    ...buttonStyle,
                    color: WHITE,
                    backgroundColor: selected ? BRAND_ORANGE : DARK,
                    border: `1px solid ${
                      selected ? BRAND_ORANGE : "rgba(255,255,255,0.18)"
                    }`,
                  }}
                >
                  {filter.label}
                </button>
              );
            })}
          </div>

          {locationNote && (
            <p
              style={{
                marginTop: 16,
                color: MUTED,
                fontSize: 13,
                lineHeight: 1.5,
              }}
            >
              {locationNote}
            </p>
          )}
        </div>
      </section>

      <section
        className="section"
        onTouchStart={handleRefreshTouchStart}
        onTouchEnd={(event) => void handleRefreshTouchEnd(event)}
      >
        <div className="container">
          {isRefreshing && (
            <div
              role="status"
              aria-live="polite"
              style={{
                ...messageStyle,
                marginTop: 0,
                color: MUTED,
                textAlign: "center",
              }}
            >
              Refreshing events…
            </div>
          )}

          {loading ? (
            <div
              role="status"
              aria-live="polite"
              style={{
                ...messageStyle,
                padding: "36px 20px",
                textAlign: "center",
                color: MUTED,
              }}
            >
              Loading events…
            </div>
          ) : error ? (
            <div role="alert" style={{ ...messageStyle, padding: 24 }}>
              <h3 style={{ color: WHITE, marginTop: 0 }}>
                Unable to load events
              </h3>
              <p style={{ color: MUTED, margin: "8px 0 18px" }}>{error}</p>
              <button
                type="button"
                onClick={() => void loadEvents(1)}
                style={{
                  ...buttonStyle,
                  color: WHITE,
                  backgroundColor: BRAND_ORANGE,
                  border: `1px solid ${BRAND_ORANGE}`,
                }}
              >
                Try again
              </button>
            </div>
          ) : visibleEvents.length === 0 ? (
            <div
              className="listing-card"
              style={{
                padding: "36px 24px",
                textAlign: "center",
                borderRadius: 14,
                border: `1px solid ${BORDER}`,
                backgroundColor: "#1D1D1A",
              }}
            >
              <p style={{ color: MUTED, lineHeight: 1.7, margin: 0 }}>
                No events available in this category yet.
              </p>
            </div>
          ) : (
            <>
              <div className="listing-grid">
                {visibleEvents.map((event) => {
                  const openSpots = spotsLeft(event);
                  const corporate = event.type === "corporate-league";
                  const distanceLabel = formatDistanceKm(event.distanceKm);
                  const unavailable =
                    event.status === "closed" ||
                    event.status === "cancelled" ||
                    event.status === "full" ||
                    openSpots === 0;

                  return (
                    <article
                      className="listing-card"
                      key={event.id}
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        minWidth: 0,
                        height: "100%",
                        overflow: "hidden",
                        borderRadius: 14,
                        border: `1px solid ${BORDER}`,
                        backgroundColor: "#1D1D1A",
                      }}
                    >
                      <div
                        className="visual"
                        style={{
                          position: "relative",
                          minHeight: 180,
                          background: corporate ? DARK : DARK_GREEN,
                          padding: 22,
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "flex-start",
                          justifyContent: "space-between",
                          gap: 18,
                          overflow: "hidden",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            flexWrap: "wrap",
                            alignItems: "flex-start",
                            gap: 8,
                            maxWidth: "100%",
                          }}
                        >
                          <span style={badgeStyle}>{event.sport}</span>
                          <span
                            style={{
                              ...badgeStyle,
                              backgroundColor: corporate
                                ? DARK_GREEN
                                : "#292925",
                              border: `1px solid ${BORDER}`,
                            }}
                          >
                            {EVENT_TYPE_LABELS[event.type] || event.type}
                          </span>
                          <span
                            style={{
                              ...badgeStyle,
                              backgroundColor: "#292925",
                              border: `1px solid ${BORDER}`,
                            }}
                          >
                            {formatStatus(
                              event.status === "cancelled"
                                ? "closed"
                                : event.status,
                            )}
                          </span>
                        </div>

                        <div className="field-lines" />

                        <h3
                          style={{
                            position: "relative",
                            zIndex: 1,
                            color: WHITE,
                            margin: 0,
                            maxWidth: "100%",
                            overflowWrap: "anywhere",
                            textShadow: "0 2px 12px rgba(0,0,0,0.25)",
                          }}
                        >
                          {event.title}
                        </h3>
                      </div>

                      <div
                        className="body"
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          flex: 1,
                          gap: 12,
                          padding: 20,
                          color: WHITE,
                        }}
                      >
                        <div style={{ fontSize: 13, fontWeight: 600 }}>
                          <span style={{ color: BRAND_ORANGE }}>▦ </span>
                          {formatEventDate(event.date)}
                        </div>

                        <div
                          style={{
                            color: MUTED,
                            fontSize: 13,
                            lineHeight: 1.6,
                          }}
                        >
                          <span style={{ color: BRAND_ORANGE }}>◷ </span>
                          {formatEventTime(event.startTime)} –{" "}
                          {formatEventTime(event.endTime)}
                        </div>

                        <div
                          style={{
                            color: MUTED,
                            fontSize: 13,
                            lineHeight: 1.6,
                            overflowWrap: "anywhere",
                          }}
                        >
                          <span style={{ color: BRAND_ORANGE }}>⌖ </span>
                          {event.venue}, {event.city}
                          {distanceLabel ? ` · ${distanceLabel}` : ""}
                        </div>

                        <div
                          style={{
                            color: MUTED,
                            fontSize: 13,
                            lineHeight: 1.6,
                          }}
                        >
                          <span style={{ color: BRAND_ORANGE }}>₹ </span>
                          {formatFee(event.fee)}
                        </div>

                        <div
                          style={{
                            color: MUTED,
                            fontSize: 13,
                            lineHeight: 1.6,
                          }}
                        >
                          <span style={{ color: BRAND_ORANGE }}>♧ </span>
                          {event.registeredCount}/{event.capacity} players
                          {openSpots > 0
                            ? ` · ${openSpots} spots left`
                            : " · Full"}
                        </div>

                        {event.skillLevel && (
                          <div
                            style={{
                              color: MUTED,
                              fontSize: 13,
                              lineHeight: 1.6,
                            }}
                          >
                            <span style={{ color: BRAND_ORANGE }}>◈ </span>
                            Skill: {event.skillLevel}
                          </div>
                        )}

                        <div
                          className="bottom"
                          style={{
                            display: "flex",
                            flexWrap: "wrap",
                            alignItems: "center",
                            gap: 10,
                            marginTop: "auto",
                            paddingTop: 18,
                          }}
                        >
                          <Link
                            className="btn btn-primary"
                            href={`/events/${encodeURIComponent(event.id)}`}
                            style={{
                              display: "inline-flex",
                              flex: "1 1 160px",
                              minHeight: 42,
                              alignItems: "center",
                              justifyContent: "center",
                              padding: "10px 13px",
                              borderRadius: 999,
                              border: `1px solid ${BRAND_ORANGE}`,
                              backgroundColor: unavailable
                                ? "#343430"
                                : BRAND_ORANGE,
                              color: WHITE,
                              fontSize: 12,
                              fontWeight: 700,
                              textAlign: "center",
                              textDecoration: "none",
                              whiteSpace: "nowrap",
                            }}
                          >
                            View details →
                          </Link>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>

              {hasMore && (
                <div
                  ref={loadMoreRef}
                  aria-hidden="true"
                  style={{ height: 1, width: "100%" }}
                />
              )}

              {hasMore && (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 12,
                    marginTop: 24,
                  }}
                >
                  {loadMoreError && (
                    <div
                      role="alert"
                      style={{
                        ...messageStyle,
                        width: "100%",
                        maxWidth: 520,
                        borderColor: "rgba(255,100,100,0.45)",
                      }}
                    >
                      <p style={{ margin: "0 0 12px", color: "#FF9999" }}>
                        Could not load more events: {loadMoreError}
                      </p>
                      <button
                        type="button"
                        onClick={() => void loadEvents(page + 1, true)}
                        style={{
                          ...buttonStyle,
                          color: WHITE,
                          backgroundColor: BRAND_ORANGE,
                          border: `1px solid ${BRAND_ORANGE}`,
                        }}
                      >
                        Try loading again
                      </button>
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={loadingMore}
                    onClick={() => void loadEvents(page + 1, true)}
                    style={{
                      ...buttonStyle,
                      minWidth: 190,
                      color: WHITE,
                      backgroundColor: loadingMore ? "#343430" : DARK,
                      border: `1px solid ${BORDER}`,
                      cursor: loadingMore ? "wait" : "pointer",
                    }}
                  >
                    {loadingMore ? "Loading…" : "Load more events"}
                  </button>
                </div>
              )}

              {!hasMore && events.length > 0 && (
                <p
                  style={{
                    marginTop: 28,
                    color: MUTED,
                    textAlign: "center",
                    fontSize: 13,
                  }}
                >
                  You&apos;ve reached the end of the available events.
                </p>
              )}
            </>
          )}
        </div>
      </section>
    </main>
  );
}
