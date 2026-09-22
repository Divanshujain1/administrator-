import type { ReviewMetrics } from "./mockData";

export default function ReviewMetricsStrip({
  metrics,
}: {
  metrics: ReviewMetrics;
}) {
  const cards = [
    {
      label: "Average Rating",
      value: metrics.averageRating.toFixed(1),
    },
    {
      label: "Total Reviews",
      value: String(metrics.totalReviews),
    },
    {
      label: "New This Month",
      value: String(metrics.newThisMonth),
    },
    {
      label: "Response Rate",
      value: `${metrics.responseRate}%`,
    },
    {
      label: "Needs Response",
      value: String(metrics.needsResponse),
    },
  ];

  return (
    <div className="mb-4 grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-5">
      {cards.map((card) => (
        <div
          key={card.label}
          className="rounded-lg border border-border bg-dark px-3 py-3"
        >
          <p className="text-[11px] font-semibold tracking-wide text-cream-dim uppercase">
            {card.label}
          </p>
          <p className="mt-1.5 font-[family-name:var(--font-syne)] text-3xl font-extrabold text-cream">
            {card.value}
          </p>
        </div>
      ))}
    </div>
  );
}
