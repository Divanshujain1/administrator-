import {
  formatReviewDate,
  starsLabel,
  type Review,
} from "./mockData";

type ReviewCardProps = {
  review: Review;
  onOpen: (id: string) => void;
  onRespond: (id: string) => void;
};

function sentimentClass(s: Review["sentiment"]) {
  if (s === "Positive")
    return "border-emerald-500/40 bg-emerald-500/15 text-emerald-300";
  if (s === "Negative")
    return "border-red-500/40 bg-red-500/15 text-red-300";
  return "border-border bg-dark2 text-cream-dim";
}

function responseClass(s: Review["responseStatus"]) {
  if (s === "Needs Response")
    return "border-amber-500/40 bg-amber-500/15 text-amber-200";
  return "border-border bg-dark2 text-cream-dim";
}

export default function ReviewCard({
  review,
  onOpen,
  onRespond,
}: ReviewCardProps) {
  return (
    <article className="rounded-lg border border-border bg-dark px-4 py-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <button
          type="button"
          onClick={() => onOpen(review.id)}
          className="min-w-0 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange"
        >
          <h3 className="font-[family-name:var(--font-syne)] text-lg font-bold text-cream hover:text-orange">
            {review.reviewerName}
          </h3>
          <p
            className="mt-0.5 text-sm text-cream"
            aria-label={`Rating ${review.rating} out of 5`}
          >
            <span className="text-orange" aria-hidden>
              {starsLabel(review.rating)}
            </span>{" "}
            <span className="font-semibold">{review.rating.toFixed(1)}</span>
            <span className="text-cream-dim"> / 5</span>
          </p>
        </button>
        <div className="flex flex-wrap gap-1.5">
          <span
            className={`rounded border px-2 py-0.5 text-[10px] font-semibold ${sentimentClass(review.sentiment)}`}
          >
            {review.sentiment}
          </span>
          <span
            className={`rounded border px-2 py-0.5 text-[10px] font-semibold ${responseClass(review.responseStatus)}`}
          >
            {review.responseStatus}
          </span>
        </div>
      </div>

      <p className="mt-2 text-xs text-cream-dim">
        {review.facilityName} · {formatReviewDate(review.date)}
      </p>
      <p className="mt-2 line-clamp-3 text-sm text-cream">{review.text}</p>

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => onOpen(review.id)}
          className="rounded border border-border bg-dark2 px-2.5 py-1.5 text-xs font-semibold text-cream hover:border-orange/40 hover:text-orange"
        >
          View
        </button>
        {review.responseStatus === "Needs Response" ? (
          <button
            type="button"
            onClick={() => onRespond(review.id)}
            className="rounded-[3px] bg-orange px-2.5 py-1.5 text-xs font-bold tracking-wide text-ink uppercase hover-accent-lift"
          >
            Respond
          </button>
        ) : null}
      </div>
    </article>
  );
}
