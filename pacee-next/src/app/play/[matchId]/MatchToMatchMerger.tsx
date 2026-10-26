
"use client";

import { useCallback, useEffect, useState } from "react";
import { ApiError, api } from "@/lib/api";
import { getAuthToken } from "@/lib/auth";
import "./MatchToMatchMerger.css";

type Candidate = {
  id: string;
  title: string;
  sportName: string;
  startDate: string;
  startTime: string;
  timeFlexible: boolean;
  venue: { id: number; name: string | null; city: string | null } | null;
  locationText: string | null;
  playerCount: number;
  capacity: number;
  remainingSlots: number;
  skillLevel: string;
  depositAmount: number;
  timeDifferenceMinutes: number;
  skillGap: number;
  combinedPlayerCount: number;
  combinedCapacity: number;
  combinedRemainingSlots: number;
  depositTermsDiffer: boolean;
};

type Decision = {
  matchId: string;
  organizerId: string;
  decision: "pending" | "accepted" | "declined";
  decidedAt: string | null;
};

type OfferMatch = {
  id: string;
  title: string;
  startDate: string;
  startTime: string;
};

type OfferState =
  | "pending"
  | "accepted_by_one"
  | "declined"
  | "expired"
  | "cancelled"
  | "invalidated"
  | "completed";

type Offer = {
  id: string;
  state: OfferState;
  expiresAt: string | null;
  canonicalMatchId: string | null;
  matches?: OfferMatch[];
  decisions?: Decision[];
};

type CandidatesResponse = {
  sourceMatch: {
    id: string;
    title: string;
    sportName: string;
  };
  candidates: Candidate[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    hasMore: boolean;
  };
};

type OffersResponse = {
  offers: Offer[];
  pagination?: {
    page: number;
    limit: number;
    total: number;
    hasMore: boolean;
  };
};

type OfferResponse = { offer: Offer };

const ACTIVE_STATES: OfferState[] = ["pending", "accepted_by_one"];

const STATE_LABELS: Record<OfferState, string> = {
  pending: "Awaiting both organisers",
  accepted_by_one: "One organiser accepted",
  declined: "Declined",
  expired: "Expired",
  cancelled: "Cancelled",
  invalidated: "No longer eligible",
  completed: "Merge completed",
};

function formatDate(date: string, time?: string) {
  const raw = time ? `${date}T${time}` : date;
  const parsed = new Date(raw);

  if (Number.isNaN(parsed.getTime())) return [date, time].filter(Boolean).join(" · ");

  return parsed.toLocaleString(undefined, {
    dateStyle: "medium",
    ...(time ? { timeStyle: "short" as const } : {}),
  });
}

function formatDuration(minutes: number) {
  const absolute = Math.abs(minutes);
  if (absolute < 60) return `${absolute} min`;
  const hours = Math.floor(absolute / 60);
  const remainder = absolute % 60;
  return remainder ? `${hours}h ${remainder}m` : `${hours}h`;
}

function makeIdempotencyKey() {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }

  return `merge-${Date.now()}-${Math.random().toString(36).slice(2, 14)}`;
}

function readError(error: unknown) {
  if (error instanceof ApiError) {
    switch (error.status) {
      case 401:
        return "Please sign in again to manage match merge offers.";
      case 403:
        return "Only the organiser of this match can perform this action.";
      case 404:
        return "This match or offer is no longer available.";
      case 409:
        return error.message || "The offer changed or one of the matches is no longer eligible.";
      default:
        return error.message || "The request could not be completed.";
    }
  }

  return error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";
}

export default function MatchToMatchMerger({
  matchId,
}: {
  matchId: string;
}) {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showCandidates, setShowCandidates] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const token = await getAuthToken();
      if (!token) {
        setCandidates([]);
        setOffers([]);
        setError("Sign in to view match merge offers.");
        return;
      }

      const encodedId = encodeURIComponent(matchId);
      const [candidateResult, offerResult] = await Promise.all([
        api<CandidatesResponse>(
          `/api/v1/match-merge-offers/candidates/${encodedId}?page=1&limit=50`,
          { token },
        ),
        api<OffersResponse>(
          `/api/v1/match-merge-offers?matchId=${encodedId}&page=1&limit=50`,
          { token },
        ),
      ]);

      setCandidates(
        Array.isArray(candidateResult.candidates)
          ? candidateResult.candidates
          : [],
      );
      setOffers(
        Array.isArray(offerResult.offers) ? offerResult.offers : [],
      );
    } catch (err) {
      setError(readError(err));
    } finally {
      setLoading(false);
    }
  }, [matchId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const createOffer = async (candidate: Candidate) => {
    setBusyId(candidate.id);
    setError("");
    setNotice("");

    try {
      const token = await getAuthToken();
      if (!token) throw new Error("Please sign in to create a merge offer.");

      await api<OfferResponse>("/api/v1/match-merge-offers", {
        method: "POST",
        token,
        body: {
          matchId,
          counterpartMatchId: candidate.id,
          idempotencyKey: makeIdempotencyKey(),
        },
      });

      setNotice(`Merge offer sent to the organiser of “${candidate.title}”.`);
      setSelectedId("");
      await loadData();
    } catch (err) {
      setError(readError(err));
    } finally {
      setBusyId("");
    }
  };

  const decideOffer = async (
    offer: Offer,
    action: "accept" | "decline",
  ) => {
    setBusyId(offer.id);
    setError("");
    setNotice("");

    try {
      const token = await getAuthToken();
      if (!token) throw new Error("Please sign in to respond to this offer.");

      await api<OfferResponse>(
        `/api/v1/match-merge-offers/${encodeURIComponent(offer.id)}/decision`,
        {
          method: "POST",
          token,
          body: { action },
        },
      );

      setNotice(
        action === "accept"
          ? "Your acceptance has been recorded."
          : "You declined this merge offer.",
      );
      await loadData();
    } catch (err) {
      setError(readError(err));
      await loadData();
    } finally {
      setBusyId("");
    }
  };

  const cancelOffer = async (offer: Offer) => {
    if (
      typeof window !== "undefined" &&
      !window.confirm("Cancel this merge offer?")
    ) {
      return;
    }

    setBusyId(offer.id);
    setError("");
    setNotice("");

    try {
      const token = await getAuthToken();
      if (!token) throw new Error("Please sign in to cancel this offer.");

      await api<OfferResponse>(
        `/api/v1/match-merge-offers/${encodeURIComponent(offer.id)}/cancel`,
        { method: "POST", token },
      );

      setNotice("Merge offer cancelled.");
      await loadData();
    } catch (err) {
      setError(readError(err));
    } finally {
      setBusyId("");
    }
  };

  const activeOffers = offers.filter((offer) =>
    ACTIVE_STATES.includes(offer.state),
  );

  return (
    <section className="match-merge-panel" aria-labelledby="match-merge-title">
      <div className="match-merge-heading">
        <div>
          <p className="match-merge-eyebrow">PLAY TOGETHER</p>
          <h2 id="match-merge-title">Merge with another match</h2>
          <p className="match-merge-intro">
            Find a nearby eligible match and invite its organiser to combine
            both groups. The merge happens only when both organisers accept.
          </p>
        </div>

        <button
          type="button"
          className="match-merge-refresh"
          onClick={() => void loadData()}
          disabled={loading || Boolean(busyId)}
        >
          Refresh
        </button>
      </div>

      {error && (
        <div className="match-merge-message is-error" role="alert">
          {error}
        </div>
      )}
      {notice && (
        <div className="match-merge-message is-success" role="status">
          {notice}
        </div>
      )}

      {loading ? (
        <p className="match-merge-muted" aria-live="polite">
          Loading eligible matches and offers…
        </p>
      ) : (
        <>
          <div className="match-merge-subheading">
            <div>
              <h3>Current offers</h3>
              <p className="match-merge-muted">
                Offers expire after 20 minutes. Check back here for updates.
              </p>
            </div>
          </div>

          {offers.length === 0 ? (
            <p className="match-merge-empty">
              No merge offers for this match yet.
            </p>
          ) : (
            <div className="match-merge-offers">
              {offers.map((offer) => {
                const currentDecision = offer.decisions?.find(
                  (decision) => decision.matchId === matchId,
                );
                const canDecide =
                  ACTIVE_STATES.includes(offer.state) &&
                  currentDecision?.decision === "pending";
                const isBusy = busyId === offer.id;

                return (
                  <article className="match-merge-offer" key={offer.id}>
                    <div className="match-merge-offer-top">
                      <span
                        className={`match-merge-state state-${offer.state}`}
                      >
                        {STATE_LABELS[offer.state]}
                      </span>
                      {offer.expiresAt && ACTIVE_STATES.includes(offer.state) && (
                        <span className="match-merge-expiry">
                          Expires {formatDate(offer.expiresAt)}
                        </span>
                      )}
                    </div>

                    <div className="match-merge-pair">
                      {(offer.matches ?? []).map((item) => (
                        <div className="match-merge-pair-match" key={item.id}>
                          <strong>{item.title}</strong>
                          <span>
                            {formatDate(item.startDate, item.startTime)}
                          </span>
                          {item.id === matchId && (
                            <span className="match-merge-current">
                              This match
                            </span>
                          )}
                        </div>
                      ))}
                    </div>

                    {offer.decisions && offer.decisions.length > 0 && (
                      <div className="match-merge-decisions">
                        {offer.decisions.map((decision) => (
                          <div
                            className="match-merge-decision"
                            key={decision.matchId}
                          >
                            <span>
                              {decision.matchId === matchId
                                ? "Your decision"
                                : "Other organiser"}
                            </span>
                            <strong
                              className={`decision-${decision.decision}`}
                            >
                              {decision.decision === "pending"
                                ? "Waiting"
                                : decision.decision === "accepted"
                                  ? "Accepted"
                                  : "Declined"}
                            </strong>
                          </div>
                        ))}
                      </div>
                    )}

                    {offer.state === "completed" && offer.canonicalMatchId && (
                      <p className="match-merge-completed">
                        Merge completed. Combined match ID:{" "}
                        <code>{offer.canonicalMatchId}</code>
                      </p>
                    )}

                    <div className="match-merge-actions">
                      {canDecide && (
                        <>
                          <button
                            type="button"
                            className="match-merge-button is-primary"
                            onClick={() => void decideOffer(offer, "accept")}
                            disabled={Boolean(busyId)}
                          >
                            {isBusy ? "Saving…" : "Accept offer"}
                          </button>
                          <button
                            type="button"
                            className="match-merge-button is-secondary"
                            onClick={() => void decideOffer(offer, "decline")}
                            disabled={Boolean(busyId)}
                          >
                            Decline
                          </button>
                        </>
                      )}

                      {ACTIVE_STATES.includes(offer.state) &&
                        currentDecision?.decision !== "pending" && (
                          <p className="match-merge-muted">
                            Your decision has been recorded. Waiting for the
                            other organiser.
                          </p>
                        )}

                      {offer.state === "completed" && offer.canonicalMatchId && (
                        <a
                          className="match-merge-button is-primary"
                          href={`/play/${encodeURIComponent(offer.canonicalMatchId)}`}
                        >
                          View combined match
                        </a>
                      )}

                      {ACTIVE_STATES.includes(offer.state) && (
                        <button
                          type="button"
                          className="match-merge-cancel"
                          onClick={() => void cancelOffer(offer)}
                          disabled={Boolean(busyId)}
                        >
                          Cancel offer
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          <div className="match-merge-candidate-heading">
            <div>
              <h3>Eligible matches</h3>
              <p className="match-merge-muted">
                Matches are checked for compatible sport, timing, capacity and
                location.
              </p>
            </div>
            <button
              type="button"
              className="match-merge-text-button"
              onClick={() => setShowCandidates((visible) => !visible)}
              aria-expanded={showCandidates}
            >
              {showCandidates ? "Hide matches" : "Show matches"}
            </button>
          </div>

          {showCandidates && (
            candidates.length === 0 ? (
              <p className="match-merge-empty">
                No eligible matches were found right now. Try refreshing later.
              </p>
            ) : (
              <div className="match-merge-candidates">
                {candidates.map((candidate) => {
                  const alreadyOffered = activeOffers.some((offer) =>
                    offer.matches?.some((item) => item.id === candidate.id),
                  );
                  const selected = selectedId === candidate.id;

                  return (
                    <article
                      className={`match-merge-candidate ${selected ? "is-selected" : ""}`}
                      key={candidate.id}
                    >
                      <div className="match-merge-candidate-top">
                        <div>
                          <h4>{candidate.title}</h4>
                          <p className="match-merge-muted">
                            {candidate.sportName} ·{" "}
                            {candidate.skillLevel || "Skill level not specified"}
                          </p>
                        </div>
                        <span className="match-merge-time-gap">
                          {formatDuration(candidate.timeDifferenceMinutes)} apart
                        </span>
                      </div>

                      <div className="match-merge-facts">
                        <div>
                          <span>Starts</span>
                          <strong>
                            {formatDate(candidate.startDate, candidate.startTime)}
                          </strong>
                        </div>
                        <div>
                          <span>Location</span>
                          <strong>
                            {candidate.venue?.name ||
                              candidate.locationText ||
                              "Location to be confirmed"}
                            {candidate.venue?.city
                              ? `, ${candidate.venue.city}`
                              : ""}
                          </strong>
                        </div>
                        <div>
                          <span>Players</span>
                          <strong>
                            {candidate.playerCount} / {candidate.capacity}
                          </strong>
                        </div>
                        <div>
                          <span>Combined estimate</span>
                          <strong>
                            {candidate.combinedPlayerCount} players ·{" "}
                            {candidate.combinedRemainingSlots} open slots
                          </strong>
                        </div>
                      </div>

                      {candidate.depositTermsDiffer && (
                        <p className="match-merge-warning">
                          Deposit amounts differ between the two matches. Review
                          the terms before accepting an offer.
                        </p>
                      )}

                      {alreadyOffered ? (
                        <p className="match-merge-muted">
                          An active offer already involves this match.
                        </p>
                      ) : (
                        <>
                          {selected && (
                            <p className="match-merge-confirmation">
                              Send an offer to this match’s organiser? They’ll
                              need to accept, and you’ll also need to accept
                              before either match is combined.
                            </p>
                          )}
                          <button
                            type="button"
                            className="match-merge-button is-primary"
                            onClick={() => {
                              if (selected) {
                                void createOffer(candidate);
                              } else {
                                setSelectedId(candidate.id);
                              }
                            }}
                            disabled={Boolean(busyId)}
                          >
                            {busyId === candidate.id
                              ? "Sending…"
                              : selected
                                ? "Confirm and send offer"
                                : "Propose merge"}
                          </button>
                          {selected && (
                            <button
                              type="button"
                              className="match-merge-button is-secondary"
                              onClick={() => setSelectedId("")}
                              disabled={Boolean(busyId)}
                            >
                              Back
                            </button>
                          )}
                        </>
                      )}
                    </article>
                  );
                })}
              </div>
            )
          )}
        </>
      )}
    </section>
  );
}
