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
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { getAuthToken } from "@/lib/auth";

type Match = {
  id: string;
  title: string;
  sport: string;
  matchType: string;
  matchDate: string;
  startTime: string;
  endTime: string;
  timeFlexible: boolean;
  maxPlayers: number;
  currentPlayers: number;
  skillLevel: string;
  depositAmount: number;
  visibility: string;
  locationText: string | null;
  status: string;
  creator: {
    id: string;
    displayName: string | null;
    photoUrl: string | null;
    skillLevel: string | null;
  };
  groupName: string | null;
  groupMemberCount: number | null;
};

type MatchesResponse = {
  matches: Match[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    hasMore: boolean;
  };
};

const EVENT_TYPES = [
  "All",
  "Pacee Organized Match",
  "Community Tournament",
  "Turf Open Day",
  "City Challenge",
  "Corporate League",
  "Coaching Session",
] as const;

type EventType = (typeof EVENT_TYPES)[number];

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

function formatMatchDate(value: string) {
  if (!value) return "Date not specified";

  const date = new Date(`${value.slice(0, 10)}T00:00:00`);

  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatTime(value: string) {
  if (!value) return "Time not specified";

  const match = value.match(/^(\d{1,2}):(\d{2})/);

  if (!match) return value;

  const hours = Number(match[1]);
  const minutes = Number(match[2]);

  if (hours > 23 || minutes > 59) return value;

  const date = new Date();
  date.setHours(hours, minutes, 0, 0);

  return new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function getAvailableSpots(match: Match) {
  return Math.max(0, match.maxPlayers - match.currentPlayers);
}

function formatEventType(value: string) {
  if (!value?.trim()) return "MATCH";

  return value
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function isCorporateLeague(match: Match) {
  return `${match.title} ${match.matchType}`
    .toLowerCase()
    .includes("corporate league");
}

function isPublicMatch(match: Match) {
  return match.visibility?.trim().toLowerCase() === "public";
}

function getFeeLabel(amount: number) {
  return amount > 0 ? `₹${amount.toLocaleString("en-IN")}` : "Free";
}

function matchesEventType(_match: Match, eventType: EventType) {
  if (eventType === "All") return true;

  // The existing matches feed is used for Community Tournament.
  // Other categories will be implemented later.
  return eventType === "Community Tournament";
}

export default function EventsClient() {
  const router = useRouter();

  const [matches, setMatches] = useState<Match[]>([]);
  const [activeEventType, setActiveEventType] =
    useState<EventType>("All");

  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [loadMoreError, setLoadMoreError] = useState("");

  const [joiningId, setJoiningId] = useState<string | null>(null);
  const [joinMessage, setJoinMessage] = useState("");
  const [joinError, setJoinError] = useState("");
  const [requestedIds, setRequestedIds] = useState<string[]>([]);

  const loadMoreRef = useRef<HTMLDivElement | null>(null);
  const loadingMoreRef = useRef(false);
  const touchStartY = useRef<number | null>(null);

  const loadMatches = useCallback(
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

        if (!token) {
          setMatches([]);
          setHasMore(false);
          setError("Please sign in to discover upcoming matches.");
          return;
        }

        const params = new URLSearchParams({
          page: String(requestedPage),
          limit: "10",
        });

        const data = await api<MatchesResponse>(
          `/api/v1/matches/feed?${params.toString()}`,
          { token }
        );

        const fetchedMatches = Array.isArray(data.matches)
          ? data.matches
          : [];

        setMatches((current) => {
          if (!append) return fetchedMatches;

          const existingIds = new Set(
            current.map((match) => match.id)
          );

          return [
            ...current,
            ...fetchedMatches.filter(
              (match) => !existingIds.has(match.id)
            ),
          ];
        });

        setHasMore(
          fetchedMatches.length > 0 &&
            Boolean(data.pagination?.hasMore)
        );

        setPage(data.pagination?.page ?? requestedPage);
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Failed to load matches. Please try again.";

        if (append) {
          setLoadMoreError(message);
        } else {
          setError(message);
          setMatches([]);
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
    []
  );

  useEffect(() => {
    void loadMatches(1);
  }, [loadMatches]);

  const visibleMatches = useMemo(() => {
    return matches.filter((match) => {
      if (isCorporateLeague(match) && !isPublicMatch(match)) {
        return false;
      }

      return matchesEventType(match, activeEventType);
    });
  }, [matches, activeEventType]);

  useEffect(() => {
    const sentinel = loadMoreRef.current;

    if (!sentinel || !hasMore || loading || error) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (
          entries[0]?.isIntersecting &&
          !loadingMoreRef.current
        ) {
          void loadMatches(page + 1, true);
        }
      },
      {
        root: null,
        rootMargin: "300px 0px",
        threshold: 0,
      }
    );

    observer.observe(sentinel);

    return () => observer.disconnect();
  }, [hasMore, loading, error, page, loadMatches]);

  const handleRefreshTouchStart = (
    event: TouchEvent<HTMLElement>
  ) => {
    touchStartY.current =
      window.scrollY <= 0 && event.touches.length > 0
        ? event.touches[0].clientY
        : null;
  };

  const handleRefreshTouchEnd = async (
    event: TouchEvent<HTMLElement>
  ) => {
    const startY = touchStartY.current;
    touchStartY.current = null;

    if (startY === null || loading || isRefreshing) return;

    const endY = event.changedTouches[0]?.clientY;

    if (
      endY !== undefined &&
      endY - startY > 80 &&
      window.scrollY <= 0
    ) {
      setIsRefreshing(true);

      try {
        await loadMatches(1);
      } finally {
        setIsRefreshing(false);
      }
    }
  };

  async function handleJoin(matchId: string) {
    setJoinMessage("");
    setJoinError("");

    if (requestedIds.includes(matchId)) return;

    try {
      setJoiningId(matchId);

      const token = await getAuthToken();

      if (!token) {
        router.push("/login");
        return;
      }

      await api(
        `/api/v1/matches/${encodeURIComponent(matchId)}/join`,
        {
          method: "POST",
          token,
        }
      );

      setRequestedIds((current) =>
        current.includes(matchId)
          ? current
          : [...current, matchId]
      );

      setJoinMessage("Your request was submitted successfully.");
    } catch (err) {
      setJoinError(
        err instanceof Error
          ? err.message
          : "Unable to submit your join request. Please try again."
      );
    } finally {
      setJoiningId(null);
    }
  }

  const showCategoryPlaceholder =
    activeEventType !== "All" &&
    activeEventType !== "Community Tournament";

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
            role="group"
            aria-label="Filter events by type"
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 10,
              marginTop: 24,
            }}
          >
            {EVENT_TYPES.map((eventType) => {
              const selected = activeEventType === eventType;

              return (
                <button
                  key={eventType}
                  type="button"
                  onClick={() => setActiveEventType(eventType)}
                  aria-pressed={selected}
                  style={{
                    ...buttonStyle,
                    color: WHITE,
                    backgroundColor: selected ? BRAND_ORANGE : DARK,
                    border: `1px solid ${
                      selected
                        ? BRAND_ORANGE
                        : "rgba(255,255,255,0.18)"
                    }`,
                  }}
                >
                  {eventType}
                </button>
              );
            })}
          </div>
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
              Refreshing matches…
            </div>
          )}

          {joinMessage && (
            <div
              role="status"
              aria-live="polite"
              style={{
                ...messageStyle,
                borderColor: "rgba(87,190,130,0.45)",
                backgroundColor: "rgba(35,112,67,0.16)",
              }}
            >
              <span style={{ color: "#8BE0A7", fontWeight: 700 }}>
                Request submitted
              </span>
              <div style={{ marginTop: 4 }}>{joinMessage}</div>
            </div>
          )}

          {joinError && (
            <div
              role="alert"
              style={{
                ...messageStyle,
                borderColor: "rgba(255,100,100,0.45)",
                backgroundColor: "rgba(130,35,35,0.16)",
              }}
            >
              <span style={{ color: "#FF9999", fontWeight: 700 }}>
                Could not submit request
              </span>
              <div style={{ marginTop: 4 }}>{joinError}</div>
            </div>
          )}

          {showCategoryPlaceholder ? (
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
              <p
                style={{
                  color: MUTED,
                  lineHeight: 1.7,
                  margin: 0,
                }}
              >
                This category will be implemented later.
              </p>
            </div>
          ) : loading ? (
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
              Loading matches…
            </div>
          ) : error ? (
            <div role="alert" style={{ ...messageStyle, padding: 24 }}>
              <h3 style={{ color: WHITE, marginTop: 0 }}>
                Unable to load matches
              </h3>

              <p style={{ color: MUTED, margin: "8px 0 18px" }}>
                {error}
              </p>

              <button
                type="button"
                onClick={() => void loadMatches(1)}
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
          ) : visibleMatches.length === 0 ? (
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
              <p
                style={{
                  color: MUTED,
                  lineHeight: 1.7,
                  margin: 0,
                }}
              >
                No matches available in this category yet.
              </p>
            </div>
          ) : (
            <>
              <div className="listing-grid">
                {visibleMatches.map((match) => {
                  const spotsLeft = getAvailableSpots(match);
                  const requested = requestedIds.includes(match.id);
                  const joining = joiningId === match.id;
                  const unavailable =
                    spotsLeft === 0 || match.status !== "upcoming";
                  const corporate = isCorporateLeague(match);

                  return (
                    <article
                      className="listing-card"
                      key={match.id}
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
                          <span style={badgeStyle}>{match.sport}</span>

                          <span
                            style={{
                              ...badgeStyle,
                              backgroundColor: corporate
                                ? DARK_GREEN
                                : "#292925",
                              border: `1px solid ${BORDER}`,
                            }}
                          >
                            {formatEventType(match.matchType)}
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
                          {match.title}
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
                          {formatMatchDate(match.matchDate)}
                        </div>

                        <div
                          style={{
                            color: MUTED,
                            fontSize: 13,
                            lineHeight: 1.6,
                          }}
                        >
                          <span style={{ color: BRAND_ORANGE }}>◷ </span>
                          {formatTime(match.startTime)} –{" "}
                          {formatTime(match.endTime)}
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
                          {match.locationText || "Location not specified"}
                        </div>

                        <div
                          style={{
                            color: MUTED,
                            fontSize: 13,
                            lineHeight: 1.6,
                          }}
                        >
                          <span style={{ color: BRAND_ORANGE }}>₹ </span>
                          {getFeeLabel(match.depositAmount)}
                        </div>

                        <div
                          style={{
                            color: MUTED,
                            fontSize: 13,
                            lineHeight: 1.6,
                          }}
                        >
                          <span style={{ color: BRAND_ORANGE }}>♧ </span>
                          {match.currentPlayers}/{match.maxPlayers} players
                          {spotsLeft > 0
                            ? ` · ${spotsLeft} spots left`
                            : " · Full"}
                        </div>

                        <div
                          style={{
                            color: MUTED,
                            fontSize: 13,
                            lineHeight: 1.6,
                          }}
                        >
                          <span style={{ color: BRAND_ORANGE }}>◈ </span>
                          Skill: {match.skillLevel || "Not specified"}
                        </div>

                        {match.groupName && (
                          <div
                            style={{
                              color: MUTED,
                              fontSize: 13,
                              lineHeight: 1.6,
                              overflowWrap: "anywhere",
                            }}
                          >
                            <span style={{ color: BRAND_ORANGE }}>◎ </span>
                            Community: {match.groupName}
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
                            className="btn btn-dark"
                            href={`/play/${encodeURIComponent(match.id)}`}
                            style={{
                              display: "inline-flex",
                              flex: "1 1 110px",
                              minHeight: 42,
                              alignItems: "center",
                              justifyContent: "center",
                              padding: "10px 13px",
                              borderRadius: 999,
                              border: `1px solid ${BORDER}`,
                              backgroundColor: "#292925",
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

                          <button
                            type="button"
                            className="btn btn-primary"
                            disabled={joining || requested || unavailable}
                            onClick={() => void handleJoin(match.id)}
                            style={{
                              display: "inline-flex",
                              flex: "1 1 140px",
                              minHeight: 42,
                              alignItems: "center",
                              justifyContent: "center",
                              padding: "10px 13px",
                              borderRadius: 999,
                              border: `1px solid ${
                                joining || requested || unavailable
                                  ? "rgba(255,255,255,0.12)"
                                  : BRAND_ORANGE
                              }`,
                              backgroundColor:
                                joining || requested || unavailable
                                  ? "#343430"
                                  : BRAND_ORANGE,
                              color: WHITE,
                              fontSize: 12,
                              fontWeight: 700,
                              lineHeight: 1.3,
                              cursor:
                                joining || requested || unavailable
                                  ? "not-allowed"
                                  : "pointer",
                              whiteSpace: "normal",
                            }}
                          >
                            {joining
                              ? "Sending…"
                              : requested
                                ? "Request sent"
                                : spotsLeft === 0
                                  ? "Full"
                                  : match.status !== "upcoming"
                                    ? "Unavailable"
                                    : "Request to join"}
                          </button>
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
                      <p
                        style={{
                          margin: "0 0 12px",
                          color: "#FF9999",
                        }}
                      >
                        Could not load more matches: {loadMoreError}
                      </p>

                      <button
                        type="button"
                        onClick={() =>
                          void loadMatches(page + 1, true)
                        }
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
                    onClick={() => void loadMatches(page + 1, true)}
                    style={{
                      ...buttonStyle,
                      minWidth: 190,
                      color: WHITE,
                      backgroundColor: loadingMore ? "#343430" : DARK,
                      border: `1px solid ${BORDER}`,
                      cursor: loadingMore ? "wait" : "pointer",
                    }}
                  >
                    {loadingMore ? "Loading…" : "Load more matches"}
                  </button>
                </div>
              )}

              {!hasMore && matches.length > 0 && (
                <p
                  style={{
                    marginTop: 28,
                    color: MUTED,
                    textAlign: "center",
                    fontSize: 13,
                  }}
                >
                  You&apos;ve reached the end of the available matches.
                </p>
              )}
            </>
          )}
        </div>
      </section>
    </main>
  );
}