"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { getAuthToken } from "@/lib/auth";

type Match = {
  id: string;
  creatorId: string;
  sportId: string;
  title: string;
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
  latitude: number | null;
  longitude: number | null;
  groupId: string | null;
  status: string;
  createdAt: string;
  updatedAt: string;
  sport: string;
  creator: {
    id: string;
    displayName: string | null;
    photoUrl: string | null;
    skillLevel: string | null;
  };
  groupName: string | null;
  groupMemberCount: number | null;
};

type MatchResponse = {
  match: Match;
};

function formatDate(date: string) {
  const parsed = new Date(`${date}T00:00:00`);

  if (Number.isNaN(parsed.getTime())) return date;

  return parsed.toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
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

function formatMatchType(type: string) {
  return type
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function getSpotsText(match: Match) {
  const spotsLeft = Math.max(match.maxPlayers - match.currentPlayers, 0);

  if (spotsLeft === 0) return "Match is full";

  return `${spotsLeft} ${spotsLeft === 1 ? "spot" : "spots"} remaining`;
}

function getStatusLabel(status: string) {
  return status
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export default function MatchDetailClient({
  matchId,
}: {
  matchId: string;
}) {
  const [match, setMatch] = useState<Match | null>(null);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [joined, setJoined] = useState(false);
  const [error, setError] = useState("");
  const [viewerMessage, setViewerMessage] = useState("");

  const loadMatch = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      setViewerMessage("");

      const token = await getAuthToken();

      if (!token) {
        setMatch(null);
        setError("Please sign in to view this match.");
        return;
      }

      const data = await api<MatchResponse>(
        `/api/v1/matches/${encodeURIComponent(matchId)}`,
        { token }
      );

      setMatch(data.match);
    } catch (err) {
      setMatch(null);
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load match details."
      );
    } finally {
      setLoading(false);
    }
  }, [matchId]);

  useEffect(() => {
    void loadMatch();
  }, [loadMatch]);

  async function handleJoin() {
    try {
      setJoining(true);
      setError("");
      setViewerMessage("");

      const token = await getAuthToken();

      if (!token) {
        window.location.href = "/signin";
        return;
      }

      await api(`/api/v1/matches/${encodeURIComponent(matchId)}/join`, {
        method: "POST",
        token,
      });

      setJoined(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to send the join request."
      );
    } finally {
      setJoining(false);
    }
  }

  function handleJoinAsViewer() {
    setError("");
    setViewerMessage(
      "Viewer registration is not available yet. No registration has been submitted."
    );
  }

  if (loading) {
    return (
      <main className="match-detail-page">
        <section className="section">
          <div className="container">
            <div className="match-detail-loading">
              <div className="match-skeleton match-skeleton-large" />
              <div className="match-skeleton match-skeleton-title" />
              <div className="match-skeleton match-skeleton-line" />
              <div className="match-skeleton match-skeleton-line short" />
            </div>
          </div>
        </section>
      </main>
    );
  }

  if (error && !match) {
    return (
      <main className="match-detail-page">
        <section className="section">
          <div className="container">
            <div className="empty-state">
              <h3>Unable to load match</h3>
              <p>{error}</p>

              <div className="match-detail-actions">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => void loadMatch()}
                >
                  Try again
                </button>

                <Link href="/signin" className="btn btn-secondary">
                  Sign in
                </Link>

                <Link href="/play" className="btn btn-secondary">
                  Back to Play
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
    );
  }

  if (!match) return null;

  const isFull = match.currentPlayers >= match.maxPlayers;

  return (
    <main className="match-detail-page">
      <section className="match-detail-hero">
        <div className="container">
          <Link href="/play" className="match-back-link">
            ← Back to Play
          </Link>

          <div className="match-detail-hero-grid">
            <div>
              <div className="eyebrow">Match details</div>

              <h1>{match.title}</h1>

              <p className="match-detail-description">
                Join this {match.sport.toLowerCase()} game and play with
                people matched to the game.
              </p>


<div className="match-detail-tags">
  <span>{match.sport}</span>
  <span>{formatMatchType(match.matchType)}</span>
  <span>{formatSkillLevel(match.skillLevel)}</span>
  <span>{getStatusLabel(match.status)}</span>
</div>
            </div>

            <div className="match-detail-join-card">
              <div>
                <span className="match-detail-price-label">Deposit</span>
                <strong>₹{match.depositAmount}</strong>
              </div>

              <div className="match-detail-spots">
                {getSpotsText(match)}
              </div>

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
                  onClick={() => void handleJoin()}
                  disabled={joining || isFull}
                >
                  {joining
                    ? "Joining..."
                    : isFull
                      ? "Match full"
                      : "Join match →"}
                </button>
              )}

              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleJoinAsViewer}
              >
                Join as Viewer
              </button>

              {error && (
                <p className="match-detail-error">{error}</p>
              )}

              {viewerMessage && (
                <p className="match-detail-error" role="status">
                  {viewerMessage}
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="section match-detail-content">
        <div className="container">
          <div className="match-detail-grid">
            <div className="match-detail-main">
              <section className="match-detail-card">
                <div className="match-detail-card-heading">
                  <div>
                    <div className="eyebrow">When & where</div>
                    <h2>Match information</h2>
                  </div>
                </div>

                <div className="match-info-grid">
                  <div className="match-info-item">
                    <span>Date</span>
                    <strong>{formatDate(match.matchDate)}</strong>
                  </div>

                  <div className="match-info-item">
                    <span>Time</span>
                    <strong>
                      {formatTime(match.startTime)} –{" "}
                      {formatTime(match.endTime)}
                    </strong>
                  </div>

                  <div className="match-info-item">
                    <span>Location</span>
                    <strong>
                      {match.locationText || "Location to be shared"}
                    </strong>
                  </div>

                  <div className="match-info-item">
                    <span>Format</span>
                    <strong>{formatMatchType(match.matchType)}</strong>
                  </div>
                </div>
              </section>

              <section className="match-detail-card">
                <div className="match-detail-card-heading">
                  <div>
                    <div className="eyebrow">Players</div>
                    <h2>Who's playing</h2>
                  </div>

                  <span className="match-player-count">
                    {match.currentPlayers}/{match.maxPlayers}
                  </span>
                </div>

                <div className="match-player-list">
                  <div className="match-player">
                    <div className="match-player-avatar">
                      {match.creator.displayName?.charAt(0).toUpperCase() ||
                        "P"}
                    </div>

                    <div>
                      <strong>
                        {match.creator.displayName || "Match creator"}
                      </strong>

                      <span>
                        {match.creator.skillLevel
                          ? formatSkillLevel(match.creator.skillLevel)
                          : "Creator"}
                      </span>
                    </div>

                    <span className="match-player-role">Host</span>
                  </div>
                </div>

                <div className="match-empty-players">
                  <span>
                    {Math.max(
                      match.maxPlayers - match.currentPlayers,
                      0
                    )}
                  </span>{" "}
                  player spots available.
                </div>
              </section>

              <section className="match-detail-card">
                <div className="match-detail-card-heading">
                  <div>
                    <div className="eyebrow">Match setup</div>
                    <h2>Format & sides</h2>
                  </div>
                </div>

                <div className="match-setup-grid">
                  <div className="match-setup-item">
                    <span>Sport</span>
                    <strong>{match.sport}</strong>
                  </div>

                  <div className="match-setup-item">
                    <span>Match type</span>
                    <strong>{formatMatchType(match.matchType)}</strong>
                  </div>

                  <div className="match-setup-item">
                    <span>Skill level</span>
                    <strong>{formatSkillLevel(match.skillLevel)}</strong>
                  </div>

                  <div className="match-setup-item">
                    <span>Visibility</span>
                    <strong>{formatMatchType(match.visibility)}</strong>
                  </div>
                </div>
              </section>
            </div>

            <aside className="match-detail-sidebar">
              <section className="match-detail-card">
                <div className="eyebrow">Host</div>

                <div className="match-host">
                  <div className="match-host-avatar">
                    {match.creator.displayName?.charAt(0).toUpperCase() ||
                      "P"}
                  </div>

                  <div>
                    <strong>
                      {match.creator.displayName || "Match creator"}
                    </strong>

                    <span>
                      {match.creator.skillLevel
                        ? formatSkillLevel(match.creator.skillLevel)
                        : "PACEE player"}
                    </span>
                  </div>
                </div>
              </section>

              <section className="match-detail-card match-detail-note">
                <div className="eyebrow">Good to know</div>
                <h3>Show up ready to play.</h3>
                <p>
                  Check the match time and location before joining.
                </p>
              </section>

              {match.groupName && (
                <section className="match-detail-card">
                  <div className="eyebrow">Community</div>
                  <h3>{match.groupName}</h3>

                  {match.groupMemberCount !== null && (
                    <p>{match.groupMemberCount} community members</p>
                  )}
                </section>
              )}
            </aside>
          </div>
        </div>
      </section>
    </main>
  );
}
