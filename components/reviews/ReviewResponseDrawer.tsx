"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useBodyScrollLock } from "@/components/shell/useBodyScrollLock";
import {
  DEFAULT_RESPONSE_SUGGESTION,
  formatReviewDate,
  starsLabel,
  type Review,
} from "./mockData";

const inputField =
  "w-full rounded-lg border border-border bg-dark2 px-3 py-2 text-sm text-cream outline-none accent-orange focus:border-orange";
const labelCls =
  "mb-1 block text-[11px] font-semibold tracking-wide text-cream-dim uppercase";

type ReviewResponseDrawerProps = {
  open: boolean;
  review: Review | null;
  onClose: () => void;
  onSend: (reviewId: string, response: string) => void;
};

export default function ReviewResponseDrawer({
  open,
  review,
  onClose,
  onSend,
}: ReviewResponseDrawerProps) {
  const [text, setText] = useState(DEFAULT_RESPONSE_SUGGESTION);
  const [error, setError] = useState<string | null>(null);
  useBodyScrollLock(open && Boolean(review));

  useEffect(() => {
    if (!open || !review) return;
    setText(DEFAULT_RESPONSE_SUGGESTION);
    setError(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, review, onClose]);

  if (!open || !review) return null;

  function submit(e: FormEvent) {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) {
      setError("Response text is required.");
      return;
    }
    onSend(review!.id, trimmed);
  }

  return (
    <div className="fixed inset-0 z-[85] flex justify-end">
      <button
        type="button"
        className="absolute inset-0 scrim"
        aria-label="Close"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="review-response-title"
        className="relative z-[86] flex h-full w-full max-w-md flex-col border-l border-border bg-dark"
      >
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div>
            <p className="text-[10px] font-semibold tracking-wide text-orange uppercase">
              Grow
            </p>
            <h2
              id="review-response-title"
              className="mt-1 font-[family-name:var(--font-syne)] text-2xl font-extrabold text-cream"
            >
              Save response
            </h2>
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

        <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
            <div className="rounded-lg border border-border bg-dark2 px-3 py-2.5">
              <p className={labelCls}>Review summary</p>
              <p className="font-semibold text-cream">{review.reviewerName}</p>
              <p
                className="mt-0.5 text-sm text-cream-dim"
                aria-label={`Rating ${review.rating} out of 5`}
              >
                <span className="text-orange" aria-hidden>
                  {starsLabel(review.rating)}
                </span>{" "}
                {review.rating.toFixed(1)} / 5 · {review.facilityName} ·{" "}
                {formatReviewDate(review.date)}
              </p>
              <p className="mt-2 text-sm text-cream">{review.text}</p>
            </div>

            <div>
              <label htmlFor="response-text" className={labelCls}>
                Response text
              </label>
              <textarea
                id="response-text"
                rows={5}
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  setError(null);
                }}
                className={`${inputField} resize-y`}
                required
              />
              <p className="mt-1 text-xs text-cream-dim">
                Saved locally in this session. Not published externally.
              </p>
            </div>

            {error ? (
              <p className="text-sm font-medium text-red-400" role="alert">
                {error}
              </p>
            ) : null}
          </div>

          <div className="flex justify-end gap-2 border-t border-border px-5 py-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-[3px] border border-border px-4 py-2 text-xs font-semibold tracking-wide text-cream uppercase hover:border-orange/40"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-[3px] bg-orange px-4 py-2 font-[family-name:var(--font-syne)] text-xs font-bold tracking-wide text-ink uppercase hover-accent-lift"
            >
              Save response
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
