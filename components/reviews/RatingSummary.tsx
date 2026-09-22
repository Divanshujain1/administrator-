import { ratingBreakdown, type Review } from "./mockData";

export default function RatingSummary({ reviews }: { reviews: Review[] }) {
  const counts = ratingBreakdown(reviews);
  const total = reviews.length || 1;
  const avg =
    reviews.length === 0
      ? 0
      : Math.round(
          (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length) * 10,
        ) / 10;

  return (
    <section className="mb-6 rounded-lg border border-border bg-dark px-4 py-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="font-[family-name:var(--font-syne)] text-2xl font-extrabold text-cream">
            Rating summary
          </h2>
          <p className="mt-1 text-sm text-cream-dim">
            Distribution across all reviews for this venue.
          </p>
          <p className="mt-3 font-[family-name:var(--font-syne)] text-4xl font-extrabold text-cream">
            {avg.toFixed(1)}{" "}
            <span className="text-lg font-semibold text-cream-dim">/ 5</span>
          </p>
          <p className="mt-1 text-xs text-cream-dim" aria-label={`Overall rating ${avg} out of 5`}>
            Overall rating
          </p>
        </div>
        <div className="w-full max-w-md space-y-2">
          {([5, 4, 3, 2, 1] as const).map((star) => {
            const count = counts[star];
            const pct = Math.round((count / total) * 100);
            return (
              <div key={star} className="flex items-center gap-2 text-sm">
                <span className="w-8 shrink-0 font-semibold text-cream">
                  {star} ★
                </span>
                <div
                  className="h-2.5 flex-1 overflow-hidden rounded-full bg-dark2"
                  role="meter"
                  aria-valuenow={count}
                  aria-valuemin={0}
                  aria-valuemax={reviews.length}
                  aria-label={`${star} star reviews`}
                >
                  <div
                    className="h-full rounded-full bg-orange"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="w-8 shrink-0 text-right text-cream-dim">
                  {count}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
