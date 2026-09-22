import { formatInr, type CampaignMetrics } from "./mockData";

export default function CampaignMetricsStrip({ metrics }: { metrics: CampaignMetrics }) {
  const cards = [
    { label: "Active Campaigns", value: String(metrics.active) },
    { label: "Reach", value: metrics.reach.toLocaleString("en-IN") },
    { label: "Bookings Attributed", value: String(metrics.bookings) },
    { label: "Revenue Attributed", value: formatInr(metrics.revenue) },
    { label: "Credits Spent", value: String(metrics.creditsSpent) },
  ];

  return (
    <div className="mb-4 grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-5">
      {cards.map((card) => (
        <div key={card.label} className="rounded-lg border border-border bg-dark px-3 py-3">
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
