"use client";

import { useEffect } from "react";
import { useBodyScrollLock } from "@/components/shell/useBodyScrollLock";
import {
  formatReviewDate,
  starsLabel,
  type Review,
} from "./mockData";

type ReviewDetailDrawerProps = {
  review: Review | null;
  onClose: () => void;
  onRespond: (id: string) => void;
  onViewFacilities: () => void;
};

export default function ReviewDetailDrawer({
  review,
  onClose,
  onRespond,
  onViewFacilities,
}: ReviewDetailDrawerProps) {
  useBodyScrollLock(Boolean(review));

  useEffect(() => {
    if (!review) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [review, onClose]);

  if (!review) return null;

  return (
    <div className="fixed inset-0 z-[80] flex justify-end">
      <button
        type="button"
        className="absolute inset-0 scrim"
        aria-label="Close"
        onClick={onClose}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="review-drawer-title"
        className="relative z-[81] flex h-full w-full max-w-md flex-col border-l border-border bg-dark"
      >
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div>
            <p className="text-[10px] font-semibold tracking-wide text-orange uppercase">
              Review
            </p>
            <h2
              id="review-drawer-title"
              className="mt-1 font-[family-name:var(--font-syne)] text-2xl font-extrabold text-cream"
            >
              {review.reviewerName}
            </h2>
            <p
              className="mt-1 text-sm text-cream"
              aria-label={`Rating ${review.rating} out of 5`}
            >
              <span className="text-orange" aria-hidden>
                {starsLabel(review.rating)}
              </span>{" "}
              {review.rating.toFixed(1)} / 5
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-border px-2 py-1 text-sm text-cream-dim hover:text-cream"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4 text-sm">
          <dl className="grid grid-cols-2 gap-3">
            <div>
              <dt className="text-[10px] font-semibold tracking-wide text-cream-dim uppercase">
                Date
              </dt>
              <dd className="mt-0.5 text-cream">
                {formatReviewDate(review.date)}
              </dd>
            </div>
            <div>
              <dt className="text-[10px] font-semibold tracking-wide text-cream-dim uppercase">
                Sentiment
              </dt>
              <dd className="mt-0.5 text-cream">{review.sentiment}</dd>
            </div>
            <div className="col-span-2">
              <dt className="text-[10px] font-semibold tracking-wide text-cream-dim uppercase">
                Facility
              </dt>
              <dd className="mt-0.5 text-cream">{review.facilityName}</dd>
            </div>
            <div className="col-span-2">
              <dt className="text-[10px] font-semibold tracking-wide text-cream-dim uppercase">
                Response status
              </dt>
              <dd className="mt-0.5 text-cream">{review.responseStatus}</dd>
            </div>
          </dl>

          <div>
            <p className="text-[10px] font-semibold tracking-wide text-cream-dim uppercase">
              Full review
            </p>
            <p className="mt-1 leading-relaxed text-cream">{review.text}</p>
          </div>

          {review.issueCategory ? (
            <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2.5">
              <p className="text-[10px] font-semibold tracking-wide text-amber-200 uppercase">
                Potential operational issue
              </p>
              <p className="mt-1 text-sm text-cream">{review.issueCategory}</p>
              <p className="mt-1 text-xs text-cream-dim">
                Mock classification from the review dataset — not AI-generated.
              </p>
            </div>
          ) : null}

          <div>
            <p className="text-[10px] font-semibold tracking-wide text-cream-dim uppercase">
              Related facility
            </p>
            <button
              type="button"
              onClick={onViewFacilities}
              className="mt-1 text-sm font-semibold text-orange hover:underline"
            >
              {review.facilityName} → Facilities
            </button>
          </div>

          {review.response ? (
            <div className="rounded-lg border border-border bg-dark2 px-3 py-2.5">
              <p className="text-[10px] font-semibold tracking-wide text-cream-dim uppercase">
                Your response
              </p>
              <p className="mt-1 text-cream">{review.response}</p>
              {review.responseDate ? (
                <p className="mt-2 text-xs text-cream-dim">
                  Sent {formatReviewDate(review.responseDate)}
                </p>
              ) : null}
            </div>
          ) : (
            <p className="text-sm text-cream-dim">No response yet.</p>
          )}
        </div>

        <div className="flex flex-wrap gap-2 border-t border-border px-5 py-4">
          {review.responseStatus === "Needs Response" ? (
            <button
              type="button"
              onClick={() => onRespond(review.id)}
              className="rounded-[3px] bg-orange px-3.5 py-2 font-[family-name:var(--font-syne)] text-xs font-bold tracking-wide text-ink uppercase hover-accent-lift"
            >
              Respond
            </button>
          ) : null}
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-border px-3 py-2 text-xs font-semibold tracking-wide text-cream uppercase hover:border-orange/40"
          >
            Close
          </button>
        </div>
      </aside>
    </div>
  );
}
