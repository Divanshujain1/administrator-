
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
import FilterBar from "@/components/FilterBar";
import Reveal from "@/components/Reveal";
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

const SPORTS = [
  "All sports",
  "Football",
  "Badminton",
  "Cricket",
  "Pickleball",
  "Basketball",
];

const BRAND_ORANGE = "#FA4402";
const DARK = "#171715";
const DARK_GREEN = "#173E32";
const WHITE = "#FFFFFF";
const MUTED = "rgba(255,255,255,0.68)";
const BORDER = "rgba(255,255,255,0.12)";

const filterBaseStyle = {
  minHeight: 42,
  padding: "10px 17px",
  borderRadius: 999,
  fontSize: 13,
  fontWeight: 600,
  lineHeight: 1.2,
  cursor: "pointer",
  transition: "background-color 160ms ease, border-color 160ms ease",
} as const;

const inputStyle = {
  width: "100%",
  minWidth: 0,
  minHeight: 44,
  padding: "11px 14px",
  borderRadius: 10,
  border: `1px solid ${BORDER}`,
  backgroundColor: "#20201D",
  color: WHITE,
  fontSize: 13,
  outline: "none",
  colorScheme: "dark",
} as const;

const badgeStyle = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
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

export default function EventsClient() {
  const [matches, setMatches] = useState<Match[]>([]);
  const [activeSport, setActiveSport] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [dateFilter, setDateFilter] = useState("");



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

        if (activeSport) {
          params.set("sport", activeSport);
        }

        const data = await api<MatchesResponse>(
          `/api/v1/matches/feed?${params.toString()}`,
          { token }
        );

        const fetchedMatches = Array.isArray(data.matches)
          ? data.matches
          : [];

        setMatches((current) => {
          if (!append) return fetchedMatches;

          const existingIds = new Set(current.map((match) => match.id));
          const newMatches = fetchedMatches.filter(
            (match) => !existingIds.has(match.id)
          );

          return [...current, ...newMatches];
        });

        setHasMore(
          fetchedMatches.length > 0 && Boolean(data.pagination?.hasMore)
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
    [activeSport]
  );

  useEffect(() => {
    setPage(1);
    void loadMatches(1);
  }, [loadMatches]);

  const eventTypes = useMemo(() => {
    return Array.from(
      new Set(
        matches
          .map((match) => match.matchType?.trim())
          .filter((value): value is string => Boolean(value))
      )
    ).sort((a, b) => a.localeCompare(b));
  }, [matches]);

  const visibleMatches = useMemo(() => {
  const query = searchQuery.trim().toLowerCase();

  return matches.filter((match) => {
    if (isCorporateLeague(match) && !isPublicMatch(match)) {
      return false;
    }

    const matchesSearch =
      !query ||
      [
        match.title,
        match.sport,
        match.matchType,
        match.locationText ?? "",
        match.groupName ?? "",
      ].some((value) => value.toLowerCase().includes(query));

    const matchesDate =
      !dateFilter || match.matchDate?.slice(0, 10) === dateFilter;

    return matchesSearch && matchesDate;
  });
}, [matches, searchQuery, dateFilter]);


  const hasActiveFilters = Boolean(
  searchQuery.trim() || dateFilter
);

const clearFilters = useCallback(() => {
  setSearchQuery("");
  setDateFilter("");
}, []);

  // Automatically request the next page when the list's sentinel is visible.
  useEffect(() => {
    const sentinel = loadMoreRef.current;

    if (!sentinel || !hasMore || loading || error) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];

        if (
          entry?.isIntersecting &&
          !loadingMoreRef.current &&
          !loadingMore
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
  }, [hasMore, loading, loadingMore, error, page, loadMatches]);

  const handleRefreshTouchStart = (event: TouchEvent<HTMLElement>) => {
    if (window.scrollY <= 0 && event.touches.length > 0) {
      touchStartY.current = event.touches[0].clientY;
    } else {
      touchStartY.current = null;
    }
  };

  const handleRefreshTouchEnd = async (event: TouchEvent<HTMLElement>) => {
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
        window.location.href = "/login";
        return;
      }

      await api(`/api/v1/matches/${matchId}/join`, {
        method: "POST",
        token,
      });

      setRequestedIds((current) =>
        current.includes(matchId) ? current : [...current, matchId]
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

  return (
    <main style={{ overflow: "hidden" }}>
      {/* HERO */}
      <section className="page-hero">
        <div className="container">
          <div className="eyebrow">PACEE Events</div>

          <h1>Something worth showing up for.</h1>

          <p className="subhead">
            Tournaments, mixers and community events — presented with
            the information you actually need before you commit.
          </p>

          <FilterBar
            labels={["All", "Featured", "Socials", "Tournaments", "Beginner"]}
          />
        </div>
      </section>

      {/* FEATURED EVENT */}
      <section className="section" style={{ paddingTop: 20 }}>
        <div className="container">
          <div className="event-grid">
            <Link
              className="event-large with-image"
              href="/padel-mixer"
              aria-label="Open Padel Mixer event details"
              style={{
                borderRadius: 16,
                overflow: "hidden",
                textDecoration: "none",
              }}
            >
              <div
                className="fill"
                style={{
                  color: WHITE,
                  backgroundColor: BRAND_ORANGE,
                  borderRadius: 999,
                  fontWeight: 800,
                  letterSpacing: "0.06em",
                }}
              >
                16 PLAYERS
              </div>

              <img
                className="event-cover"
                src="/assets/padel-mixer-current.png"
                alt="PACEE Padel Mixer"
              />

              <div className="event-content">
                <div className="event-meta">
                  <span>SUN 21 SEP 2026</span>
                  <span>DEUCE&SMASH · BANER</span>
                  <span>PADEL</span>
                </div>

                <h3>Padel Mixer</h3>

                <div className="event-meta">
                  <span>5:00 PM – 8:00 PM</span>
                  <span>REFRESHMENTS PROVIDED</span>
                  <span>PLAY · MEET · CONNECT</span>
                </div>
              </div>
            </Link>

            <div className="event-small">
              <article
                className="event-mini orange"
                style={{ borderRadius: 14, overflow: "hidden" }}
              >
                <span
                  className="demo-badge"
                  style={{
                    color: WHITE,
                    backgroundColor: DARK,
                    border: `1px solid ${BORDER}`,
                    fontWeight: 800,
                  }}
                >
                  DEMO
                </span>

                <span className="visual-tag" style={badgeStyle}>
                  SOCIAL
                </span>

                <div
                  style={{
                    position: "absolute",
                    bottom: 22,
                    left: 22,
                    right: 22,
                    zIndex: 2,
                  }}
                >
                  <h3 style={{ color: WHITE }}>Sunday Badminton Mixer</h3>

                  <div className="event-meta">
                    <span>Demo event</span>
                    <span>Beginner friendly</span>
                  </div>
                </div>
              </article>

              <article
                className="event-mini"
                style={{
                  borderRadius: 14,
                  overflow: "hidden",
                  backgroundColor: DARK_GREEN,
                }}
              >
                <span
                  className="demo-badge"
                  style={{
                    color: WHITE,
                    backgroundColor: DARK,
                    border: `1px solid ${BORDER}`,
                    fontWeight: 800,
                  }}
                >
                  DEMO
                </span>

                <span className="visual-tag" style={badgeStyle}>
                  OPEN DAY
                </span>

                <div
                  style={{
                    position: "absolute",
                    bottom: 22,
                    left: 22,
                    right: 22,
                    zIndex: 2,
                  }}
                >
                  <h3 style={{ color: WHITE }}>Pickleball Discovery Day</h3>

                  <div className="event-meta">
                    <span>Demo event</span>
                    <span>Wakad</span>
                  </div>
                </div>
              </article>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURED EVENT DETAILS */}
      <section className="section">
        <div className="container">
          <div
            className="live-head"
            style={{
              gap: 24,
              alignItems: "center",
            }}
          >
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="eyebrow">Featured event</div>

              <h2 className="section-title">
                Padel Mixer · Play. Meet. Connect.
              </h2>

              <p className="subhead">
                Open the featured event for its overview, schedule, rules,
                scoring, venue map, organiser and registration information.
              </p>
            </div>

            <Link
              className="btn btn-primary"
              href="/padel-mixer"
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                flexShrink: 0,
                color: WHITE,
                backgroundColor: BRAND_ORANGE,
                border: `1px solid ${BRAND_ORANGE}`,
                borderRadius: 999,
                fontWeight: 700,
                textDecoration: "none",
              }}
            >
              View full event →
            </Link>
          </div>
        </div>
      </section>

      {/* LIVE MATCHES / EVENT LIST */}
      <section
        className="section"
        onTouchStart={handleRefreshTouchStart}
        onTouchEnd={(event) => void handleRefreshTouchEnd(event)}
      >
        <div className="container">
          <div className="eyebrow">Live from PACEE</div>

          <h2 className="section-title">Find your next game.</h2>

          <p className="subhead">
            Discover upcoming matches and send a request to join.
          </p>

          {/* PULL-TO-REFRESH FEEDBACK */}
          {isRefreshing && (
            <div
              role="status"
              aria-live="polite"
              style={{
                ...messageStyle,
                marginTop: 16,
                marginBottom: 0,
                color: MUTED,
                textAlign: "center",
              }}
            >
              Refreshing matches…
            </div>
          )}

          {/* SEARCH AND EVENT FILTERS */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 190px), 1fr))",
              gap: 12,
              marginTop: 24,
            }}
          >
            <div>
              <label
                htmlFor="event-search"
                style={{
                  display: "block",
                  marginBottom: 7,
                  color: MUTED,
                  fontSize: 12,
                  fontWeight: 600,
                }}
              >
                Search events
              </label>

              <input
                id="event-search"
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search title, sport, venue…"
                style={inputStyle}
              />
            </div>

            <div>
              <label
                htmlFor="event-date-filter"
                style={{
                  display: "block",
                  marginBottom: 7,
                  color: MUTED,
                  fontSize: 12,
                  fontWeight: 600,
                }}
              >
                Date
              </label>

              <input
                id="event-date-filter"
                type="date"
                value={dateFilter}
                onChange={(event) => setDateFilter(event.target.value)}
                style={inputStyle}
              />
            </div>


          </div>

          {/* SPORT FILTERS */}
          <div
            role="group"
            aria-label="Filter matches by sport"
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 10,
              margin: "20px 0 28px",
            }}
          >
            {SPORTS.map((sport) => {
              const value = sport === "All sports" ? "" : sport;
              const selected = activeSport === value;

              return (
                <button
                  key={sport}
                  type="button"
                  onClick={() => setActiveSport(value)}
                  aria-pressed={selected}
                  className={selected ? "btn btn-primary" : "btn btn-dark"}
                  style={{
                    ...filterBaseStyle,
                    color: WHITE,
                    backgroundColor: selected ? BRAND_ORANGE : DARK,
                    border: `1px solid ${
                      selected ? BRAND_ORANGE : "rgba(255,255,255,0.18)"
                    }`,
                    boxShadow: selected
                      ? "0 4px 14px rgba(250,68,2,0.18)"
                      : "none",
                  }}
                >
                  {sport}
                </button>
              );
            })}
          </div>

          {/* ACTIVE FILTER SUMMARY */}
          {!loading && !error && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: 12,
                marginBottom: 18,
                color: MUTED,
                fontSize: 13,
              }}
            >
              <span>
                Showing {visibleMatches.length} of {matches.length} loaded{" "}
                {matches.length === 1 ? "match" : "matches"}
              </span>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  style={{
                    border: 0,
                    padding: "6px 0",
                    background: "transparent",
                    color: BRAND_ORANGE,
                    fontWeight: 700,
                    fontSize: 13,
                    cursor: "pointer",
                  }}
                >
                  Clear filters
                </button>
              )}
            </div>
          )}

          {/* JOIN FEEDBACK */}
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

          {/* INITIAL LOADING */}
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
              <span
                style={{
                  display: "block",
                  color: BRAND_ORANGE,
                  fontSize: 25,
                  marginBottom: 10,
                }}
                aria-hidden="true"
              >
                ◌
              </span>
              Loading upcoming matches…
            </div>
          ) : error ? (
            /* ERROR STATE */
            <div
              role="alert"
              style={{
                ...messageStyle,
                padding: 24,
              }}
            >
              <h3 style={{ color: WHITE, marginTop: 0 }}>
                Unable to load matches
              </h3>

              <p style={{ color: MUTED, margin: "8px 0 18px" }}>
                {error}
              </p>

              <button
                type="button"
                className="btn btn-primary"
                onClick={() => void loadMatches(1)}
                style={{
                  ...filterBaseStyle,
                  color: WHITE,
                  backgroundColor: BRAND_ORANGE,
                  border: `1px solid ${BRAND_ORANGE}`,
                }}
              >
                Try again
              </button>
            </div>
          ) : matches.length === 0 ? (
            /* NO MATCHES FROM THE API */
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
              <h3 style={{ color: WHITE, marginTop: 0 }}>
                No matches available
              </h3>

              <p
                style={{
                  color: MUTED,
                  maxWidth: 420,
                  margin: "0 auto",
                  lineHeight: 1.7,
                }}
              >
                There are no matches available right now. Please check again
                later.
              </p>
            </div>
          ) : visibleMatches.length === 0 ? (
            /* FILTERED EMPTY STATE */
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
              <h3 style={{ color: WHITE, marginTop: 0 }}>
                No matching events
              </h3>

              <p
                style={{
                  color: MUTED,
                  maxWidth: 440,
                  margin: "0 auto 18px",
                  lineHeight: 1.7,
                }}
              >
                Try changing your search or filters to find available matches.
              </p>

              <button
                type="button"
                onClick={clearFilters}
                className="btn btn-primary"
                style={{
                  ...filterBaseStyle,
                  color: WHITE,
                  backgroundColor: BRAND_ORANGE,
                  border: `1px solid ${BRAND_ORANGE}`,
                }}
              >
                Clear filters
              </button>
            </div>
          ) : (
            <>
              {/* MATCH / EVENT CARDS */}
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
                      {/* CARD BANNER */}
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

                      {/* CARD DETAILS */}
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
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 8,
                            color: WHITE,
                            fontSize: 13,
                            fontWeight: 600,
                          }}
                        >
                          <span
                            aria-hidden="true"
                            style={{ color: BRAND_ORANGE }}
                          >
                            ▦
                          </span>
                          {formatMatchDate(match.matchDate)}
                        </div>

                        <div
                          className="info"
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
                          className="info"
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
                          className="info"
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
                          className="info"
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
                          className="info"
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
                            className="info"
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

                        {/* CARD ACTIONS */}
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
                            View match →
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
                              opacity: 1,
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

              {/* INFINITE-SCROLL SENTINEL */}
              {hasMore && (
                <div
                  ref={loadMoreRef}
                  aria-hidden="true"
                  style={{ height: 1, width: "100%" }}
                />
              )}

              {/* PAGINATION FALLBACK */}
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
                        Could not load more matches: {loadMoreError}
                      </p>

                      <button
                        type="button"
                        onClick={() => void loadMatches(page + 1, true)}
                        style={{
                          ...filterBaseStyle,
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
                    className="btn btn-dark"
                    disabled={loadingMore}
                    onClick={() => void loadMatches(page + 1, true)}
                    style={{
                      ...filterBaseStyle,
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

      {/* DEMO EXPERIENCES */}
      <section className="section">
        <div className="container">
          <div className="eyebrow">More events</div>

          <h2 className="section-title">Preview experiences.</h2>

          <div className="listing-grid">
            <Reveal as="article" className="listing-card">
              <span
                className="demo-badge"
                style={{
                  color: WHITE,
                  backgroundColor: DARK,
                  border: `1px solid ${BORDER}`,
                  fontWeight: 800,
                }}
              >
                DEMO
              </span>

              <div
                className="visual"
                style={{
                  position: "relative",
                  background: DARK_GREEN,
                  overflow: "hidden",
                }}
              >
                <span className="visual-tag" style={badgeStyle}>
                  COMMUNITY
                </span>

                <div className="field-lines" />
              </div>

              <div className="body">
                <h3>Evening Social</h3>
                <div className="info">Demo event · Baner · Multi-sport</div>

                <div className="bottom">
                  <span style={{ color: MUTED, fontSize: 13 }}>
                    Preview only
                  </span>
                </div>
              </div>
            </Reveal>

            <Reveal as="article" className="listing-card">
              <span
                className="demo-badge"
                style={{
                  color: WHITE,
                  backgroundColor: DARK,
                  border: `1px solid ${BORDER}`,
                  fontWeight: 800,
                }}
              >
                DEMO
              </span>

              <div
                className="visual"
                style={{
                  position: "relative",
                  background: DARK,
                  overflow: "hidden",
                }}
              >
                <span className="visual-tag" style={badgeStyle}>
                  TOURNAMENT
                </span>

                <div className="field-lines" />
              </div>

              <div className="body">
                <h3>Pune Community Cup</h3>
                <div className="info">Demo event · Multi-sport</div>

                <div className="bottom">
                  <span style={{ color: MUTED, fontSize: 13 }}>
                    Preview only
                  </span>
                </div>
              </div>
            </Reveal>

            <Reveal as="article" className="listing-card">
              <span
                className="demo-badge"
                style={{
                  color: WHITE,
                  backgroundColor: DARK,
                  border: `1px solid ${BORDER}`,
                  fontWeight: 800,
                }}
              >
                DEMO
              </span>

              <div
                className="visual"
                style={{
                  position: "relative",
                  background: BRAND_ORANGE,
                  overflow: "hidden",
                }}
              >
                <span
                  className="visual-tag"
                  style={{
                    ...badgeStyle,
                    backgroundColor: DARK,
                  }}
                >
                  BEGINNER
                </span>

                <div className="field-lines" />
              </div>

              <div className="body">
                <h3>First Game Friday</h3>
                <div className="info">Demo event · Hinjewadi</div>

                <div className="bottom">
                  <span style={{ color: MUTED, fontSize: 13 }}>
                    Preview only
                  </span>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>
    </main>
  );
}
