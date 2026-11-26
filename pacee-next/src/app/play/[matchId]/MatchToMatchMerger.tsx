
"use client";

import { useCallback, useEffect, useState } from "react";
import { ApiError, api } from "@/lib/api";
import { getAuthToken } from "@/lib/auth";

type MergeMatch = {
  id: string;
  title?: string | null;
  sportName?: string | null;
  startDate?: string | null;
  startTime?: string | null;
  timeFlexible?: boolean | null;
  venue?: {
    id?: string | null;
    name?: string | null;
    city?: string | null;
  } | null;
  city?: string | null;
  locationText?: string | null;
  playerCount?: number | null;
  capacity?: number | null;
  remainingSlots?: number | null;
  skillLevel?: string | null;
  timeDifferenceMinutes?: number | null;
  combinedPlayerCount?: number | null;
  combinedCapacity?: number | null;
  combinedRemainingSlots?: number | null;
  depositTermsDiffer?: boolean;
};

type CandidateResponse = {
  sourceMatch?: MergeMatch;
  candidates?: MergeMatch[];
  pagination?: {
    page: number;
    limit: number;
    total: number;
    hasMore: boolean;
  };
};

type OfferResponse = {
  offer?: {
    id: string;
    state: string;
  };
};

function createMergeRequestKey() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `merge-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

function formatDate(date?: string | null, time?: string | null) {
  if (!date) return "Date to be confirmed";

  const parsed = new Date(`${date}T${time || "00:00:00"}`);

  if (Number.isNaN(parsed.getTime())) {
    return [date, time].filter(Boolean).join(" · ");
  }

  return parsed.toLocaleString(undefined, {
    dateStyle: "medium",
    ...(time ? { timeStyle: "short" as const } : {}),
  });
}

function readError(error: unknown) {
  if (error instanceof ApiError) {
    switch (error.status) {
      case 401:
        return "Please sign in again to use Match Merge.";
      case 403:
        return "You don't have permission to merge this match.";
      case 404:
        return "The match or Match Merge endpoint could not be found.";
      case 409:
        return (
          error.message ||
          "These matches are no longer eligible. Refresh and try again."
        );
      default:
        return error.message || "The request could not be completed.";
    }
  }

  return error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";
}

function isEligibilityNotice(error: unknown) {
  return (
    error instanceof ApiError &&
    /match is not eligible for a merger offer/i.test(error.message)
  );
}

function getLocation(match: MergeMatch) {
  const name =
    match.venue?.name ||
    match.locationText ||
    "Location to be confirmed";

  const city = match.venue?.city || match.city;

  return city && !name.toLowerCase().includes(city.toLowerCase())
    ? `${name}, ${city}`
    : name;
}

const styles = `
  .match-merge-panel {
    --merge-border: var(--border-color, #e5e7eb);
    --merge-muted: var(--text-muted, #6b7280);
    margin: 1.5rem 0;
    padding: clamp(1rem, 3vw, 1.5rem);
    border: 1px solid var(--merge-border);
    border-radius: 18px;
    background: var(--card-background, #fff);
    color: var(--text-primary, #171717);
    min-width: 0;
    box-shadow: 0 5px 22px rgba(15, 23, 42, 0.035);
  }

  .match-merge-panel *,
  .match-merge-panel *::before,
  .match-merge-panel *::after {
    box-sizing: border-box;
  }

  .match-merge-heading,
  .match-merge-candidate-heading,
  .match-merge-candidate-top {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 1rem;
  }

  .match-merge-heading h2 {
    margin: 0;
    font-size: clamp(1.25rem, 2.5vw, 1.65rem);
    line-height: 1.25;
    letter-spacing: -0.035em;
    font-weight: 800;
  }

  .match-merge-eyebrow {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin: 0 0 0.45rem;
    color: #000 !important;
    font-size: 0.72rem;
    font-weight: 850;
    letter-spacing: 0.12em;
  }

  .match-merge-eyebrow-dot {
    display: inline-block;
    flex: 0 0 8px;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: #f97316;
  }

  .match-merge-intro {
    max-width: 620px;
    margin: 0.6rem 0 0;
    color: var(--merge-muted);
    font-size: 0.92rem;
    line-height: 1.65;
  }

  .match-merge-panel h3 {
    margin: 0;
    font-size: 1.05rem;
    font-weight: 800;
  }

  .match-merge-panel h4 {
    margin: 0;
    font-size: 1rem;
    line-height: 1.4;
    font-weight: 800;
    overflow-wrap: anywhere;
  }

  .match-merge-muted {
    margin: 0.35rem 0 0;
    color: var(--merge-muted);
    font-size: 0.85rem;
    line-height: 1.55;
  }

  .match-merge-refresh,
  .match-merge-button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: 40px;
    padding: 0.6rem 0.9rem;
    border: 1px solid transparent;
    border-radius: 10px;
    font: inherit;
    font-size: 0.82rem;
    font-weight: 750;
    text-align: center;
    cursor: pointer;
    transition: background 160ms ease, border-color 160ms ease,
      transform 160ms ease, opacity 160ms ease;
  }

  .match-merge-refresh {
    flex-shrink: 0;
    border-color: var(--merge-border);
    background: var(--card-background, #fff);
    color: inherit;
  }

  .match-merge-refresh:hover:not(:disabled),
  .match-merge-button.is-secondary:hover:not(:disabled) {
    background: var(--card-inner-background, #f3f4f6);
  }

  .match-merge-button.is-primary {
    background: var(--accent-color, #2563eb);
    color: #fff;
  }

  .match-merge-button.is-primary:hover:not(:disabled) {
    filter: brightness(0.94);
    transform: translateY(-1px);
  }

  .match-merge-button.is-secondary {
    border-color: var(--merge-border);
    background: transparent;
    color: inherit;
  }

  .match-merge-refresh:disabled,
  .match-merge-button:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }

  .match-merge-message {
    margin-top: 1rem;
    padding: 0.8rem 0.95rem;
    border: 1px solid transparent;
    border-radius: 11px;
    font-size: 0.86rem;
    line-height: 1.6;
    overflow-wrap: anywhere;
  }

  .match-merge-message.is-error {
    border-color: #fecaca;
    background: #fef2f2;
    color: #991b1b;
  }

  .match-merge-message.is-success {
    border-color: #bbf7d0;
    background: #f0fdf4;
    color: #166534;
  }

  .match-merge-message.is-info {
    border-color: #e5e7eb;
    background: #f8fafc;
    color: #475569;
  }

  .match-merge-candidate-heading {
    align-items: center;
    margin-top: 1.7rem;
  }

  .match-merge-candidates {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.9rem;
    margin-top: 0.9rem;
  }

  .match-merge-candidate {
    display: flex;
    flex-direction: column;
    min-width: 0;
    padding: 1.05rem;
    border: 1px solid var(--merge-border);
    border-radius: 15px;
    background: var(--card-inner-background, #fafafa);
    transition: border-color 160ms ease, box-shadow 160ms ease,
      transform 160ms ease;
  }

  .match-merge-candidate:hover {
    border-color: #cbd5e1;
    box-shadow: 0 6px 18px rgba(15, 23, 42, 0.045);
    transform: translateY(-1px);
  }

  .match-merge-candidate-top {
    align-items: flex-start;
  }

  .match-merge-time-gap {
    flex-shrink: 0;
    padding: 0.35rem 0.55rem;
    border: 1px solid var(--merge-border);
    border-radius: 8px;
    background: var(--card-background, #fff);
    color: var(--merge-muted);
    font-size: 0.72rem;
    font-weight: 750;
    white-space: nowrap;
  }

  .match-merge-facts {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.9rem;
    margin: 1.1rem 0;
  }

  .match-merge-facts > div {
    display: flex;
    flex-direction: column;
    gap: 0.32rem;
    min-width: 0;
  }

  .match-merge-facts span {
    color: var(--merge-muted);
    font-size: 0.75rem;
    font-weight: 550;
  }

  .match-merge-facts strong {
    overflow-wrap: anywhere;
    font-size: 0.83rem;
    line-height: 1.5;
    font-weight: 700;
  }

  .match-merge-confirmation {
    margin: 0.2rem 0 0.85rem;
    color: var(--merge-muted);
    font-size: 0.82rem;
    line-height: 1.6;
  }

  .match-merge-actions {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.6rem;
    margin-top: 0.9rem;
  }

  .match-merge-candidate > .match-merge-button {
    width: 100%;
    margin-top: auto;
  }

  .match-merge-candidate > .match-merge-confirmation {
    margin-top: 0.85rem;
  }

  .match-merge-empty {
    margin-top: 1rem;
    padding: 1.1rem;
    border: 1px dashed var(--merge-border);
    border-radius: 13px;
    color: var(--text-primary, #374151);
    font-size: 0.9rem;
    font-weight: 650;
    line-height: 1.6;
  }

  .match-merge-empty .match-merge-muted {
    font-weight: 400;
  }

  .match-merge-pagination {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-wrap: wrap;
    gap: 0.8rem;
    margin-top: 1.2rem;
  }

  .match-merge-pagination .match-merge-muted {
    margin: 0;
  }

  @media (max-width: 640px) {
    .match-merge-heading {
      align-items: flex-start;
      gap: 0.75rem;
    }

    .match-merge-candidates {
      grid-template-columns: minmax(0, 1fr);
    }

    .match-merge-candidate-top {
      flex-wrap: wrap;
      gap: 0.6rem;
    }

    .match-merge-facts {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .match-merge-actions > .match-merge-button {
      flex: 1 1 auto;
    }

    .match-merge-pagination {
      justify-content: space-between;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .match-merge-panel *,
    .match-merge-panel *::before,
    .match-merge-panel *::after {
      transition: none !important;
    }
  }
`;

export default function MatchToMatchMerger({
  matchId,
}: {
  matchId: string;
}) {
  const [matches, setMatches] = useState<MergeMatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [noticeType, setNoticeType] = useState<"success" | "info">("success");
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [total, setTotal] = useState(0);
  const [confirmMatch, setConfirmMatch] = useState<MergeMatch | null>(null);

  const loadData = useCallback(async () => {
    if (!matchId) {
      setMatches([]);
      setTotal(0);
      setHasMore(false);
      setLoading(false);
      setError("A match ID is required to find merge candidates.");
      return;
    }

    setLoading(true);
    setError("");
    setNotice("");

    try {
      const token = await getAuthToken();

      if (!token) {
        setMatches([]);
        setHasMore(false);
        setTotal(0);
        setError("Sign in to find eligible matches.");
        return;
      }

      const params = new URLSearchParams({
        page: String(page),
        limit: "20",
      });

      const result = await api<CandidateResponse>(
        `/api/v1/match-merge-offers/candidates/${encodeURIComponent(
          matchId,
        )}?${params.toString()}`,
        { token },
      );

      setMatches(Array.isArray(result.candidates) ? result.candidates : []);
      setHasMore(result.pagination?.hasMore ?? false);
      setTotal(result.pagination?.total ?? result.candidates?.length ?? 0);
    } catch (err) {
      setMatches([]);
      setHasMore(false);
      setTotal(0);

      if (isEligibilityNotice(err)) {
        // The empty state already explains that no eligible matches were found.
        // Avoid showing the same eligibility message twice.
        setError("");
      } else {
        setError(readError(err));
      }
    } finally {
      setLoading(false);
    }
  }, [matchId, page]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const sendMergeRequest = async (match: MergeMatch) => {
    if (busyId) return;

    setBusyId(match.id);
    setError("");
    setNotice("");

    try {
      const token = await getAuthToken();

      if (!token) {
        throw new Error("Please sign in to send a merge request.");
      }

      const idempotencyKey = createMergeRequestKey();

      const result = await api<OfferResponse>(
        "/api/v1/match-merge-offers",
        {
          method: "POST",
          token,
          body: {
            matchId,
            counterpartMatchId: match.id,
            idempotencyKey,
          },
        },
      );

      if (!result.offer?.id) {
        throw new Error("The server did not confirm the merge request.");
      }

      setConfirmMatch(null);
      setNotice(
        `Merge request sent to the organiser of "${
          match.title || "this match"
        }". The matches will merge only after both organisers accept.`,
      );
      setNoticeType("success");

      await loadData();
    } catch (err) {
      if (isEligibilityNotice(err)) {
        setNotice(
          "This match is no longer eligible for a merge request. Refresh to check for other eligible matches.",
        );
        setNoticeType("info");
        setError("");
      } else {
        setError(readError(err));
      }
    } finally {
      setBusyId("");
    }
  };

  return (
    <>
      <style>{styles}</style>

      <section
        className="match-merge-panel"
        aria-labelledby="match-merge-title"
      >
        <div className="match-merge-heading">
          <div>
            <p className="match-merge-eyebrow">
              <span
                className="match-merge-eyebrow-dot"
                aria-hidden="true"
              />
              PLAY TOGETHER
            </p>

            <h2 id="match-merge-title">Merge with another match</h2>

            <p className="match-merge-intro">
              Find compatible matches for this match. Both organisers must
              approve before the merge is completed.
            </p>
          </div>

          <button
            type="button"
            className="match-merge-refresh"
            onClick={() => void loadData()}
            disabled={loading || Boolean(busyId)}
          >
            {loading ? "Loading…" : "Refresh"}
          </button>
        </div>

        {error && (
          <div className="match-merge-message is-error" role="alert">
            {error}
          </div>
        )}

        {notice && (
          <div
            className={`match-merge-message ${
              noticeType === "info" ? "is-info" : "is-success"
            }`}
            role="status"
          >
            {notice}
          </div>
        )}

        {loading ? (
          <p className="match-merge-muted" aria-live="polite">
            Finding eligible matches…
          </p>
        ) : matches.length === 0 ? (
          <div className="match-merge-empty">
            No eligible matches were found for this match.
            <p className="match-merge-muted">
              Matches must satisfy the sport, city, date, timing, capacity, and
              other Match Merge requirements. Matches with missing city
              information cannot be matched by city.
            </p>
          </div>
        ) : (
          <>
            <div className="match-merge-candidate-heading">
              <div>
                <h3>Eligible matches</h3>
                <p className="match-merge-muted">
                  {total} {total === 1 ? "match" : "matches"} found
                </p>
              </div>
            </div>

            <div className="match-merge-candidates">
              {matches.map((match) => {
                const id = String(match.id);

                return (
                  <article className="match-merge-candidate" key={id}>
                    <div className="match-merge-candidate-top">
                      <div>
                        <h4>{match.title || "Untitled match"}</h4>
                        <p className="match-merge-muted">
                          {match.sportName || "Sport not specified"}
                          {match.skillLevel ? ` · ${match.skillLevel}` : ""}
                        </p>
                      </div>

                      {typeof match.timeDifferenceMinutes === "number" && (
                        <span className="match-merge-time-gap">
                          {Math.round(match.timeDifferenceMinutes)} min apart
                        </span>
                      )}
                    </div>

                    <div className="match-merge-facts">
                      <div>
                        <span>Starts</span>
                        <strong>
                          {formatDate(match.startDate, match.startTime)}
                        </strong>
                      </div>

                      <div>
                        <span>Location</span>
                        <strong>{getLocation(match)}</strong>
                      </div>

                      {match.playerCount != null &&
                        match.capacity != null && (
                          <div>
                            <span>Players</span>
                            <strong>
                              {match.playerCount} / {match.capacity}
                            </strong>
                          </div>
                        )}

                      {match.combinedRemainingSlots != null && (
                        <div>
                          <span>Combined open slots</span>
                          <strong>{match.combinedRemainingSlots}</strong>
                        </div>
                      )}
                    </div>

                    {match.depositTermsDiffer && (
                      <p className="match-merge-confirmation">
                        Note: the two matches have different deposit amounts.
                        Review the final match details before proceeding.
                      </p>
                    )}

                    {confirmMatch?.id === match.id ? (
                      <>
                        <p className="match-merge-confirmation">
                          Send a merge request for “
                          {match.title || "this match"}”? Nothing merges yet.
                          The other organiser must accept, and you must also
                          approve the merge.
                        </p>

                        <div className="match-merge-actions">
                          <button
                            type="button"
                            className="match-merge-button is-primary"
                            onClick={() => void sendMergeRequest(match)}
                            disabled={Boolean(busyId)}
                          >
                            {busyId === id
                              ? "Sending request…"
                              : "Confirm request"}
                          </button>

                          <button
                            type="button"
                            className="match-merge-button is-secondary"
                            onClick={() => setConfirmMatch(null)}
                            disabled={Boolean(busyId)}
                          >
                            Back
                          </button>
                        </div>
                      </>
                    ) : (
                      <button
                        type="button"
                        className="match-merge-button is-primary"
                        onClick={() => {
                          setError("");
                          setNotice("");
                          setConfirmMatch(match);
                        }}
                        disabled={Boolean(busyId)}
                      >
                        {busyId === id
                          ? "Sending request…"
                          : "Merge with this match"}
                      </button>
                    )}
                  </article>
                );
              })}
            </div>

            <div className="match-merge-pagination">
              <button
                type="button"
                className="match-merge-button is-secondary"
                onClick={() => {
                  setConfirmMatch(null);
                  setPage((current) => Math.max(1, current - 1));
                }}
                disabled={loading || page <= 1 || Boolean(busyId)}
              >
                Previous
              </button>

              <span className="match-merge-muted">Page {page}</span>

              <button
                type="button"
                className="match-merge-button is-secondary"
                onClick={() => {
                  setConfirmMatch(null);
                  setPage((current) => current + 1);
                }}
                disabled={loading || !hasMore || Boolean(busyId)}
              >
                Next
              </button>
            </div>
          </>
        )}
      </section>
    </>
  );
}
