"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import FilterBar from "@/components/FilterBar";
import LocationControl from "@/components/LocationControl";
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

const FILTERS = [
  { label: "All sports", value: "" },
  { label: "Football", value: "Football" },
  { label: "Badminton", value: "Badminton" },
  { label: "Cricket", value: "Cricket" },
  { label: "Pickleball", value: "Pickleball" },
  { label: "Basketball", value: "Basketball" },
];

function formatDate(date: string) {
  const parsed = new Date(`${date}T00:00:00`);

  if (Number.isNaN(parsed.getTime())) return date;

  return parsed.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

function formatTime(time: string) {
  const [hours, minutes] = time.split(":").map(Number);

  if (Number.isNaN(hours) || Number.isNaN(minutes)) return time;

  const date = new Date();
  date.setHours(hours, minutes, 0, 0);

  return date.toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatSkillLevel(level: string) {
  return level
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function getVisualStyle(sport: string) {
  switch (sport.toLowerCase()) {
    case "football":
      return { background: "#171715", tag: "FOOTBALL" };
    case "badminton":
      return {
        background: "linear-gradient(135deg,#FA4402,#ff7e47)",
        tag: "BADMINTON",
      };
    case "pickleball":
      return { background: "#173E32", tag: "PICKLEBALL" };
    case "cricket":
      return { background: "#dad8cf", tag: "CRICKET" };
    case "basketball":
      return {
        background: "linear-gradient(135deg,#ffb38f,#FA4402)",
        tag: "BASKETBALL",
      };
    default:
      return { background: "#222", tag: sport.toUpperCase() };
  }
}

function getSpotsText(match: Match) {
  const spotsLeft = Math.max(
    match.maxPlayers - match.currentPlayers,
    0
  );

  if (spotsLeft === 0) return "Full";

  return `${spotsLeft} ${spotsLeft === 1 ? "spot" : "spots"} left`;
}

export default function PlayClient() {
  const [activeSport, setActiveSport] = useState("");
  const [matches, setMatches] = useState<Match[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");

  const [joiningId, setJoiningId] = useState<string | null>(null);
  const [joinedIds, setJoinedIds] = useState<string[]>([]);

  const loadMatches = useCallback(
    async (requestedPage: number, append = false) => {
      try {
        if (append) {
          setLoadingMore(true);
        } else {
          setLoading(true);
          setError("");
        }

        const token = await getAuthToken();

        if (!token) {
          setMatches([]);
          setHasMore(false);
          setPage(1);
          setError("Please sign in to find games near you.");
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

        setMatches((current) =>
          append ? [...current, ...data.matches] : data.matches
        );

        setHasMore(data.pagination.hasMore);
        setPage(data.pagination.page);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Failed to load matches. Please try again."
        );

        if (!append) {
          setMatches([]);
          setHasMore(false);
        }
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [activeSport]
  );

  useEffect(() => {
    void loadMatches(1);
  }, [loadMatches]);

  const visibleMatches = activeSport
    ? matches.filter(
        (match) =>
          match.sport?.trim().toLowerCase() ===
          activeSport.trim().toLowerCase()
      )
    : matches;

  async function handleJoin(matchId: string) {
    try {
      setJoiningId(matchId);
      setError("");

      const token = await getAuthToken();

      if (!token) {
        window.location.href = "/login";
        return;
      }

      await api(`/api/v1/matches/${matchId}/join`, {
        method: "POST",
        token,
      });

      setJoinedIds((current) =>
        current.includes(matchId) ? current : [...current, matchId]
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to send the join request."
      );
    } finally {
      setJoiningId(null);
    }
  }

  return (
    <main>
      <section className="page-hero">
        <div className="container">
          <div className="eyebrow">Play on PACEE</div>

          <h1>Find something to play.</h1>

          <p className="subhead">
            Games that match your sport, skill, place and time — with people
            you can actually count on.
          </p>

          <div className="page-tools">
            <LocationControl />
            <div className="page-tools-filters">
              <FilterBar
                labels={FILTERS.map((filter) => filter.label)}
                activeValue={activeSport}
                values={FILTERS.map((filter) => filter.value)}
                onChange={(value) => setActiveSport(value)}
              />
            </div>
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 20 }}>
        <div className="container">
          {loading ? (
            <div className="listing-grid">
              {Array.from({ length: 6 }).map((_, index) => (
                <article
                  key={index}
                  className="listing-card"
                  aria-hidden="true"
                >
                  <div
                    className="visual"
                    style={{ background: "#e8e6df", minHeight: 180 }}
                  />

                  <div className="body">
                    <div
                      style={{
                        height: 24,
                        width: "75%",
                        background: "#e8e6df",
                        borderRadius: 6,
                      }}
                    />

                    <div
                      style={{
                        height: 18,
                        width: "55%",
                        background: "#e8e6df",
                        borderRadius: 6,
                        marginTop: 12,
                      }}
                    />
                  </div>
                </article>
              ))}
            </div>
          ) : error && matches.length === 0 ? (
            <div className="empty-state">
              <h3>Unable to load games</h3>
              <p>{error}</p>

              <Link href="/login" className="btn btn-primary">
                Sign in →
              </Link>
            </div>
          ) : visibleMatches.length === 0 ? (
            <div className="empty-state">
              <h3>No games found</h3>

              <p>
                There are no upcoming {activeSport || ""} games available
                right now.
              </p>

              {hasMore && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => void loadMatches(page + 1, true)}
                  disabled={loadingMore}
                >
                  {loadingMore ? "Loading..." : "Load more"}
                </button>
              )}
            </div>
          ) : (
            <>
              {error && (
                <div className="empty-state">
                  <p>{error}</p>
                </div>
              )}

              <div className="listing-grid">
                {visibleMatches.map((match) => {
                  const visual = getVisualStyle(match.sport);
                  const joined = joinedIds.includes(match.id);
                  const joining = joiningId === match.id;

                  return (
                    <Reveal
                      as="article"
                      className="listing-card"
                      key={match.id}
                    >
                      <Link
                        href={`/play/${match.id}`}
                        aria-label={`View details for ${match.title}`}
                        style={{
                          display: "block",
                          color: "inherit",
                          textDecoration: "none",
                          cursor: "pointer",
                        }}
                      >
                        <div
                          className="visual"
                          style={{ background: visual.background }}
                        >
                          <div className="field-lines" />
                          <span className="visual-tag">{visual.tag}</span>
                        </div>
                      </Link>

                      <div className="body">
                        <Link
                          href={`/play/${match.id}`}
                          style={{
                            color: "inherit",
                            textDecoration: "none",
                          }}
                        >
                          <h3>{match.title}</h3>
<div className="match-card-meta">
  <span>{match.sport}</span>
  <span>{match.matchType.replace(/_/g, " ")}</span>
  <span>{formatSkillLevel(match.skillLevel)}</span>
  <span>{match.visibility}</span>
</div>
                          <div className="info">
                            {formatDate(match.matchDate)} ·{" "}
                            {formatTime(match.startTime)} ·{" "}
                            {formatSkillLevel(match.skillLevel)} · ₹
                            {match.depositAmount}
                          </div>
                        </Link>

                        <div className="bottom">
                          <span>
                            <b>{getSpotsText(match)}</b>
                            <br />
                            <small>
                              {match.locationText ||
                                "Location to be shared"}
                            </small>
                          </span>

                          {joined ? (
                            <button
                              type="button"
                              className="btn btn-primary"
                              disabled
                            >
                              Request sent
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="btn btn-primary"
                              onClick={() => void handleJoin(match.id)}
                              disabled={
                                joining ||
                                match.currentPlayers >= match.maxPlayers
                              }
                            >
                              {joining
                                ? "Joining..."
                                : match.currentPlayers >= match.maxPlayers
                                ? "Match full"
                                : "Join →"}
                            </button>
                          )}
                        </div>
                      </div>
                    </Reveal>
                  );
                })}
              </div>

              {hasMore && (
                <div
                  style={{
                    display: "flex",
                    justifyContent: "center",
                    marginTop: 32,
                  }}
                >
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => void loadMatches(page + 1, true)}
                    disabled={loadingMore}
                  >
                    {loadingMore ? "Loading..." : "Load more"}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </main>
  );
}