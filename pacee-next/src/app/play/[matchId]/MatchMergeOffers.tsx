
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { getAuthToken } from "@/lib/auth";
import { fetchMyProfile } from "@/lib/profile";

type OfferState =
  | "pending"
  | "accepted_by_one"
  | "declined"
  | "expired"
  | "cancelled"
  | "invalidated"
  | "completed";

type OfferDecision = {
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

type MergeOffer = {
  id: string;
  state: OfferState;
  expiresAt: string | null;
  canonicalMatchId: string | null;
  matches?: OfferMatch[];
  decisions?: OfferDecision[];
};

type OffersResponse = {
  offers?: MergeOffer[];
  data?: { offers?: MergeOffer[] };
};

type OfferDetailResponse = { offer: MergeOffer };

type Props = { matchId: string };

function stateLabel(state: OfferState) {
  const labels: Record<OfferState, string> = {
    pending: "Awaiting organisers",
    accepted_by_one: "Partially accepted",
    declined: "Declined",
    expired: "Expired",
    cancelled: "Cancelled",
    invalidated: "No longer eligible",
    completed: "Merge completed",
  };

  return labels[state] ?? state;
}

function stateDescription(state: OfferState) {
  const descriptions: Partial<Record<OfferState, string>> = {
    pending: "Waiting for both organisers to make their decision.",
    accepted_by_one: "One organiser has accepted. Waiting for the other.",
    completed: "Both organisers accepted and the matches were merged.",
    expired: "This offer expired before both organisers accepted.",
    declined: "An organiser declined this offer.",
    cancelled: "This offer was cancelled.",
    invalidated: "The matches are no longer eligible for this offer.",
  };

  return descriptions[state] ?? "Check the offer details below.";
}

function decisionLabel(decision?: string) {
  if (decision === "accepted") return "Accepted";
  if (decision === "declined") return "Declined";
  return "Awaiting decision";
}

function formatSchedule(match: OfferMatch) {
  const date = match.startDate
    ? new Date(`${match.startDate.slice(0, 10)}T12:00:00`)
    : null;

  const dateLabel =
    date && !Number.isNaN(date.getTime())
      ? date.toLocaleDateString("en-IN", {
          weekday: "short",
          day: "numeric",
          month: "short",
          year: "numeric",
        })
      : match.startDate;

  return `${dateLabel}${match.startTime ? ` · ${match.startTime.slice(0, 5)}` : ""}`;
}

function formatExpiry(value: string) {
  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        hour: "numeric",
        minute: "2-digit",
      });
}

function stateClass(state: OfferState) {
  switch (state) {
    case "completed":
      return "merge-status--completed";
    case "pending":
      return "merge-status--pending";
    case "accepted_by_one":
      return "merge-status--partial";
    case "expired":
    case "cancelled":
    case "invalidated":
      return "merge-status--inactive";
    case "declined":
      return "merge-status--declined";
    default:
      return "merge-status--inactive";
  }
}

const styles = `
  .merge-offers {
    --merge-accent: #f47721;
    --merge-accent-hover: #d95f0b;
    --merge-accent-soft: #fff1e6;
    --merge-ink: #202124;
    --merge-muted: #50545c;
    --merge-border: #dedfe3;
    --merge-surface: #ffffff;
    --merge-subtle: #f5f5f6;
    color: var(--merge-ink);
    min-width: 0;
    padding: clamp(14px, 2.5vw, 24px);
    border-radius: 18px;
    overflow-wrap: anywhere;
    color-scheme: light;
  }

  .merge-offers,
  .merge-offers * {
    box-sizing: border-box;
  }

  .merge-offers .merge-heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    padding: 2px 0 20px;
  }

  .merge-offers .merge-eyebrow {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    color: #080808;
    font-size: 0.72rem;
    font-weight: 850;
    letter-spacing: 0.13em;
    text-transform: uppercase;
    margin-bottom: 7px;
  }

  .merge-offers .merge-eyebrow::before {
    content: "";
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--merge-accent);
  }

  .merge-offers .merge-heading h2 {
    margin: 0;
    color: var(--merge-ink);
    font-size: clamp(1.2rem, 2vw, 1.55rem);
    line-height: 1.25;
    letter-spacing: -0.035em;
    font-weight: 850;
  }

  .merge-offers .merge-subtitle {
    margin: 7px 0 0;
    max-width: 520px;
    color: var(--merge-muted);
    font-size: 0.9rem;
    line-height: 1.6;
  }

  .merge-offers .merge-refresh {
    flex-shrink: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    min-height: 40px;
    padding: 9px 14px;
    border: 1px solid #f2b487;
    border-radius: 11px;
    background: #fff8f2;
    color: #9b3f06;
    font-size: 0.84rem;
    font-weight: 800;
    cursor: pointer;
    transition: background 160ms ease, border-color 160ms ease,
      transform 160ms ease;
  }

  .merge-offers .merge-refresh:hover:not(:disabled) {
    background: #ffead9;
    border-color: var(--merge-accent);
    transform: translateY(-1px);
  }

  .merge-offers button:focus-visible,
  .merge-offers a:focus-visible,
  .merge-offers summary:focus-visible {
    outline: 3px solid rgb(244 119 33 / 45%);
    outline-offset: 3px;
  }

  .merge-offers button:disabled {
    opacity: 0.6;
    cursor: not-allowed;
    transform: none;
  }

  .merge-offers .merge-feedback {
    margin: 0 0 15px;
    padding: 12px 15px;
    border-radius: 12px;
    font-size: 0.88rem;
    font-weight: 600;
    line-height: 1.6;
    overflow-wrap: anywhere;
  }

  .merge-offers .merge-feedback--success {
    color: #17603a;
    background: #edf8f0;
    border: 1px solid #b5dfc2;
  }

  .merge-offers .merge-feedback--error {
    color: #a5261b;
    background: #fff0ed;
    border: 1px solid #f0b9b1;
  }

  .merge-offers .merge-list {
    display: grid;
    gap: 14px;
    min-width: 0;
    padding: 0;
  }

  .merge-offers .merge-card {
    min-width: 0;
    padding: clamp(15px, 2.5vw, 23px);
    border: 1px solid var(--merge-border);
    border-radius: 16px;
    background: var(--merge-surface);
    box-shadow: 0 3px 12px rgb(32 33 36 / 4%);
    transition: border-color 160ms ease, box-shadow 160ms ease;
  }

  .merge-offers .merge-card:hover {
    border-color: #f0b184;
    box-shadow: 0 7px 22px rgb(32 33 36 / 7%);
  }

  .merge-offers .merge-card--completed {
    border-color: #a8d8b7;
    border-left: 4px solid #269653;
  }

  .merge-offers .merge-card--inactive {
    background: #f7f7f8;
    border-color: #d7d9de;
    box-shadow: none;
  }

  .merge-offers .merge-card--inactive:hover {
    border-color: #bfc2c9;
    box-shadow: 0 3px 10px rgb(32 33 36 / 4%);
  }

  .merge-offers .merge-card-top {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
  }

  .merge-offers .merge-card-title {
    min-width: 0;
    flex: 1;
  }

  .merge-offers .merge-card-title h3 {
    margin: 10px 0 5px;
    color: #202124;
    font-size: 1rem;
    line-height: 1.45;
    font-weight: 850;
    letter-spacing: -0.015em;
  }

  .merge-offers .merge-description {
    margin: 0;
    color: #50545c;
    font-size: 0.85rem;
    line-height: 1.6;
  }

  .merge-offers .merge-status {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    max-width: 100%;
    padding: 6px 10px;
    border-radius: 999px;
    font-size: 0.73rem;
    line-height: 1.35;
    font-weight: 850;
    letter-spacing: 0.005em;
  }

  .merge-offers .merge-status-dot {
    width: 7px;
    height: 7px;
    flex-shrink: 0;
    border-radius: 50%;
    background: currentColor;
  }

  .merge-offers .merge-status--completed {
    color: #17603a;
    background: #dff4e5;
  }

  .merge-offers .merge-status--pending {
    color: #93410a;
    background: #ffead5;
  }

  .merge-offers .merge-status--partial {
    color: #93410a;
    background: #ffead5;
    border: 1px solid #f4c29c;
  }

  .merge-offers .merge-status--inactive {
    color: #454951;
    background: #e6e7ea;
  }

  .merge-offers .merge-status--declined {
    color: #a5261b;
    background: #fde5e2;
  }

  .merge-offers .merge-decisions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    margin-top: 15px;
  }

  .merge-offers .merge-decision {
    display: inline-flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 5px;
    padding: 7px 10px;
    border: 1px solid #d9dbe0;
    border-radius: 9px;
    color: #454951;
    background: #ffffff;
    font-size: 0.77rem;
    line-height: 1.4;
  }

  .merge-offers .merge-decision strong {
    color: #25272b;
    font-weight: 850;
  }

  .merge-offers .merge-matches {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 11px;
    margin-top: 17px;
  }

  .merge-offers .merge-match {
    min-width: 0;
    padding: 14px;
    border: 1px solid #dedfe3;
    border-radius: 12px;
    background: #ffffff;
  }

  .merge-offers .merge-match--current {
    border-color: #f0b184;
    background: #fff8f2;
  }

  .merge-offers .merge-match-heading {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    justify-content: space-between;
  }

  .merge-offers .merge-match-title {
    min-width: 0;
    color: #24262a;
    font-size: 0.88rem;
    font-weight: 800;
    line-height: 1.5;
    overflow-wrap: anywhere;
  }

  .merge-offers .merge-current-tag {
    flex-shrink: 0;
    padding: 4px 7px;
    border-radius: 5px;
    color: #9b3f06;
    background: #ffead9;
    font-size: 0.64rem;
    font-weight: 900;
    letter-spacing: 0.02em;
  }

  .merge-offers .merge-schedule {
    display: flex;
    align-items: flex-start;
    gap: 7px;
    margin: 9px 0 12px;
    color: #50545c;
    font-size: 0.79rem;
    line-height: 1.55;
    overflow-wrap: anywhere;
  }

  .merge-offers .merge-link {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: #b94a08;
    font-size: 0.83rem;
    font-weight: 850;
    text-decoration: none;
    transition: color 150ms ease;
  }

  .merge-offers .merge-link:hover {
    color: #8f3500;
    text-decoration: underline;
    text-underline-offset: 3px;
  }

  .merge-offers .merge-card-footer {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 12px;
    margin-top: 17px;
    padding-top: 15px;
    border-top: 1px solid #dedfe3;
  }

  .merge-offers .merge-expiry {
    color: #50545c;
    font-size: 0.79rem;
    line-height: 1.55;
  }

  .merge-offers .merge-expiry strong {
    color: #25272b;
    font-weight: 850;
  }

  .merge-offers .merge-actions {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 9px;
  }

  .merge-offers .merge-button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    min-height: 41px;
    padding: 10px 15px;
    border: 1px solid transparent;
    border-radius: 10px;
    font-size: 0.84rem;
    line-height: 1.3;
    font-weight: 850;
    text-decoration: none;
    cursor: pointer;
    transition: transform 150ms ease, background 150ms ease,
      border-color 150ms ease;
  }

  .merge-offers .merge-button:hover:not(:disabled) {
    transform: translateY(-1px);
  }

  .merge-offers .merge-button--primary {
    color: #ffffff;
    background: #e96b16;
    border-color: #e96b16;
  }

  .merge-offers .merge-button--primary:hover:not(:disabled) {
    color: #ffffff;
    background: #c95308;
    border-color: #c95308;
  }

  .merge-offers .merge-button--secondary {
    color: #34363b;
    background: #ffffff;
    border-color: #d6d8dd;
  }

  .merge-offers .merge-button--secondary:hover:not(:disabled) {
    background: #f2f2f3;
    border-color: #b8bbc2;
  }

  .merge-offers .merge-button--danger {
    color: #a5261b;
    background: #fff7f6;
    border-color: #e9b8b2;
  }

  .merge-offers .merge-button--danger:hover:not(:disabled) {
    color: #861b13;
    background: #fde9e6;
    border-color: #d99b93;
  }

  .merge-offers .merge-expired-details {
    margin-top: 14px;
    padding: 11px 12px;
    border: 1px solid #dedfe3;
    border-radius: 10px;
    background: #ffffff;
  }

  .merge-offers .merge-expired-details summary {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    color: #454951;
    font-size: 0.81rem;
    font-weight: 800;
    cursor: pointer;
    list-style: none;
  }

  .merge-offers .merge-expired-details summary::-webkit-details-marker {
    display: none;
  }

  .merge-offers .merge-expired-details summary::after {
    content: "+";
    flex-shrink: 0;
    color: #b94a08;
    font-size: 1.15rem;
    line-height: 1;
  }

  .merge-offers .merge-expired-details[open] summary::after {
    content: "−";
  }

  .merge-offers .merge-expired-details .merge-decisions {
    margin-top: 12px;
  }

  .merge-offers .merge-expired-details .merge-match {
    padding: 11px;
  }

  .merge-offers .merge-empty {
    padding: 26px 20px;
    border: 1px dashed #c9cbd1;
    border-radius: 14px;
    background: #f7f7f8;
    text-align: center;
    color: #50545c;
    font-size: 0.9rem;
    line-height: 1.65;
  }

  .merge-offers .merge-empty strong {
    display: block;
    margin-bottom: 5px;
    color: #25272b;
    font-size: 0.96rem;
    font-weight: 850;
  }

  @media (max-width: 560px) {
    .merge-offers {
      padding: 14px;
    }

    .merge-offers .merge-heading {
      align-items: flex-start;
      gap: 10px;
    }

    .merge-offers .merge-heading h2 {
      font-size: 1.2rem;
    }

    .merge-offers .merge-subtitle {
      font-size: 0.84rem;
    }

    .merge-offers .merge-refresh {
      min-height: 36px;
      padding: 8px 10px;
      font-size: 0.78rem;
    }

    .merge-offers .merge-card-top {
      flex-direction: column;
      align-items: flex-start;
      gap: 5px;
    }

    .merge-offers .merge-card-title h3 {
      margin-top: 9px;
    }

    .merge-offers .merge-matches {
      grid-template-columns: minmax(0, 1fr);
    }

    .merge-offers .merge-card-footer {
      align-items: stretch;
      flex-direction: column;
    }

    .merge-offers .merge-actions {
      width: 100%;
    }

    .merge-offers .merge-actions .merge-button {
      flex: 1;
    }
  }

  @media (max-width: 380px) {
    .merge-offers .merge-heading {
      flex-direction: column;
    }

    .merge-offers .merge-refresh {
      align-self: flex-start;
    }

    .merge-offers .merge-actions {
      flex-direction: column;
      align-items: stretch;
    }

    .merge-offers .merge-actions .merge-button {
      width: 100%;
      flex: initial;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .merge-offers *,
    .merge-offers *::before,
    .merge-offers *::after {
      transition: none !important;
    }
  }
`;

export default function MatchMergeOffers({ matchId }: Props) {
  const [offers, setOffers] = useState<MergeOffer[]>([]);
  const [myUserId, setMyUserId] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyOfferId, setBusyOfferId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadOffers = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const token = await getAuthToken();

      if (!token) {
        setOffers([]);
        setMyUserId("");
        setError("Sign in to view match merge requests.");
        return;
      }

      const profileResult = await fetchMyProfile(token);
      setMyUserId(profileResult.profile.id);

      const result = await api<OffersResponse>(
        "/api/v1/match-merge-offers?page=1&limit=50",
        { token }
      );

      const listed = result.offers ?? result.data?.offers ?? [];

      const relevant = listed.filter((offer) =>
        (offer.matches ?? []).some((item) => item.id === matchId)
      );

      setOffers(relevant);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load merge requests."
      );
    } finally {
      setLoading(false);
    }
  }, [matchId]);

  useEffect(() => {
    void loadOffers();
  }, [loadOffers]);

  async function refreshOffer(offerId: string) {
    const token = await getAuthToken();

    if (!token) {
      throw new Error("Please sign in again to review this offer.");
    }

    const result = await api<OfferDetailResponse>(
      `/api/v1/match-merge-offers/${encodeURIComponent(offerId)}`,
      { token }
    );

    if (!result.offer) {
      throw new Error("The server did not return the merge offer.");
    }

    setOffers((current) =>
      current.map((offer) =>
        offer.id === offerId
          ? { ...offer, ...result.offer }
          : offer
      )
    );

    return result.offer;
  }

  async function decide(offerId: string, action: "accept" | "decline") {
    if (busyOfferId) return;

    setBusyOfferId(offerId);
    setError("");
    setNotice("");

    try {
      const token = await getAuthToken();

      if (!token) {
        throw new Error("Please sign in again to review this offer.");
      }

      await api<OfferDetailResponse>(
        `/api/v1/match-merge-offers/${encodeURIComponent(offerId)}/decision`,
        {
          method: "POST",
          token,
          body: { action },
        }
      );

      const updated = await refreshOffer(offerId);

      if (updated.state === "completed") {
        setNotice("Both organisers accepted. The match merge is complete.");
      } else if (updated.state === "accepted_by_one") {
        setNotice(
          "Your acceptance was recorded. The offer is awaiting the other organiser; the matches have not merged yet."
        );
      } else if (updated.state === "declined") {
        setNotice("The merge offer was declined. No merge was completed.");
      } else {
        setNotice(
          action === "accept"
            ? "Your decision was submitted. The latest offer status is shown below."
            : "Your decision was submitted."
        );
      }

      await loadOffers();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update the merge offer."
      );
    } finally {
      setBusyOfferId("");
    }
  }

  return (
    <>
      <style>{styles}</style>

      <section className="match-detail-card merge-offers">
        <div className="merge-heading">
          <div>
            <div className="merge-eyebrow">Play together</div>
            <h2>Merge with another match</h2>
            <p className="merge-subtitle">
              Find compatible matches for this match. Both organisers must
              approve before the merge is completed.
            </p>
          </div>

          <button
            type="button"
            className="merge-refresh"
            onClick={() => void loadOffers()}
            disabled={loading || Boolean(busyOfferId)}
          >
            <span aria-hidden="true">↻</span>
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        {error && (
          <p className="merge-feedback merge-feedback--error" role="alert">
            {error}
          </p>
        )}

        {notice && (
          <p className="merge-feedback merge-feedback--success" role="status">
            {notice}
          </p>
        )}

        {loading ? (
          <div className="merge-empty" role="status">
            Loading merge requests…
          </div>
        ) : offers.length === 0 ? (
          <div className="merge-empty">
            <strong>No merge requests yet</strong>
            Merge offers involving this match will appear here.
          </div>
        ) : (
          <div className="merge-list">
            {offers.map((offer) => {
              const decisions = offer.decisions ?? [];

              const myDecision = decisions.find(
                (decision) =>
                  decision.organizerId === myUserId &&
                  decision.matchId === matchId
              );

              const otherDecisions = decisions.filter(
                (decision) => decision.matchId !== matchId
              );

              const actionable =
                (offer.state === "pending" ||
                  offer.state === "accepted_by_one") &&
                myDecision?.decision === "pending";

              const isInactive = [
                "expired",
                "declined",
                "cancelled",
                "invalidated",
              ].includes(offer.state);

              return (
                <article
                  key={offer.id}
                  className={`merge-card ${
                    offer.state === "completed"
                      ? "merge-card--completed"
                      : isInactive
                        ? "merge-card--inactive"
                        : ""
                  }`}
                >
                  <div className="merge-card-top">
                    <div className="merge-card-title">
                      <div
                        className={`merge-status ${stateClass(offer.state)}`}
                      >
                        <span className="merge-status-dot" aria-hidden="true" />
                        {stateLabel(offer.state)}
                      </div>

                      <h3>
                        {offer.state === "completed"
                          ? "Your matches have been combined"
                          : offer.state === "expired"
                            ? "This merge offer has expired"
                            : offer.state === "declined"
                              ? "Merge offer declined"
                              : offer.state === "pending"
                                ? "Waiting for organiser decisions"
                                : offer.state === "accepted_by_one"
                                  ? "One more decision needed"
                                  : "Merge offer details"}
                      </h3>

                      <p className="merge-description">
                        {stateDescription(offer.state)}
                      </p>
                    </div>
                  </div>

                  {isInactive ? (
                    <details className="merge-expired-details">
                      <summary>View match details and decisions</summary>

                      <div className="merge-decisions">
                        <span className="merge-decision">
                          <strong>You:</strong>{" "}
                          {decisionLabel(myDecision?.decision)}
                        </span>

                        <span className="merge-decision">
                          <strong>Other organiser:</strong>{" "}
                          {otherDecisions.length
                            ? otherDecisions
                                .map((item) => decisionLabel(item.decision))
                                .join(", ")
                            : "Awaiting decision"}
                        </span>
                      </div>

                      <div className="merge-matches">
                        {(offer.matches ?? []).map((item) => (
                          <div
                            key={item.id}
                            className={`merge-match ${
                              item.id === matchId
                                ? "merge-match--current"
                                : ""
                            }`}
                          >
                            <div className="merge-match-heading">
                              <div className="merge-match-title">
                                {item.title}
                              </div>

                              {item.id === matchId && (
                                <span className="merge-current-tag">
                                  THIS MATCH
                                </span>
                              )}
                            </div>

                            <div className="merge-schedule">
                              <span aria-hidden="true">◷</span>
                              {formatSchedule(item)}
                            </div>

                            <Link
                              className="merge-link"
                              href={`/play/${encodeURIComponent(item.id)}`}
                            >
                              View match <span aria-hidden="true">↗</span>
                            </Link>
                          </div>
                        ))}
                      </div>
                    </details>
                  ) : (
                    <>
                      <div className="merge-decisions">
                        <span className="merge-decision">
                          <strong>You:</strong>{" "}
                          {decisionLabel(myDecision?.decision)}
                        </span>

                        <span className="merge-decision">
                          <strong>Other organiser:</strong>{" "}
                          {otherDecisions.length
                            ? otherDecisions
                                .map((item) => decisionLabel(item.decision))
                                .join(", ")
                            : "Awaiting decision"}
                        </span>
                      </div>

                      <div className="merge-matches">
                        {(offer.matches ?? []).map((item) => (
                          <div
                            key={item.id}
                            className={`merge-match ${
                              item.id === matchId
                                ? "merge-match--current"
                                : ""
                            }`}
                          >
                            <div className="merge-match-heading">
                              <div className="merge-match-title">
                                {item.title}
                              </div>

                              {item.id === matchId && (
                                <span className="merge-current-tag">
                                  THIS MATCH
                                </span>
                              )}
                            </div>

                            <div className="merge-schedule">
                              <span aria-hidden="true">◷</span>
                              {formatSchedule(item)}
                            </div>

                            <Link
                              className="merge-link"
                              href={`/play/${encodeURIComponent(item.id)}`}
                            >
                              View match <span aria-hidden="true">↗</span>
                            </Link>
                          </div>
                        ))}
                      </div>
                    </>
                  )}

                  {offer.state === "accepted_by_one" && (
                    <p className="merge-description" style={{ marginTop: 14 }}>
                      The merge will only complete after the other organiser
                      accepts. Neither match is merged yet.
                    </p>
                  )}

                  {offer.expiresAt &&
                    (offer.state === "pending" ||
                      offer.state === "accepted_by_one") && (
                      <div className="merge-card-footer">
                        <div className="merge-expiry">
                          <strong>Offer expires:</strong>{" "}
                          {formatExpiry(offer.expiresAt)}
                        </div>
                      </div>
                    )}

                  {offer.state === "completed" && offer.canonicalMatchId && (
                    <div className="merge-card-footer">
                      <span className="merge-expiry">
                        Both organisers accepted successfully.
                      </span>

                      <Link
                        className="merge-button merge-button--primary"
                        href={`/play/${encodeURIComponent(
                          offer.canonicalMatchId
                        )}`}
                      >
                        View merged match
                        <span aria-hidden="true">↗</span>
                      </Link>
                    </div>
                  )}

                  {actionable && (
                    <div className="merge-card-footer">
                      <span className="merge-expiry">
                        Review this offer before it expires.
                      </span>

                      <div className="merge-actions">
                        <button
                          type="button"
                          className="merge-button merge-button--primary"
                          disabled={Boolean(busyOfferId)}
                          onClick={() => void decide(offer.id, "accept")}
                        >
                          {busyOfferId === offer.id
                            ? "Updating..."
                            : "✓ Accept merge"}
                        </button>

                        <button
                          type="button"
                          className="merge-button merge-button--danger"
                          disabled={Boolean(busyOfferId)}
                          onClick={() => void decide(offer.id, "decline")}
                        >
                          Decline
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}
