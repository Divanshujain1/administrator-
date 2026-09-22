import type { OpenMatchMetrics } from "./mockData";
import { formatInr } from "./mockData";

export default function OpenMatchMetricsStrip({ metrics }: { metrics: OpenMatchMetrics }) {
  const cards = [
    { label: "Upcoming Matches", value: String(metrics.upcoming) },
    { label: "Live Matches", value: String(metrics.live) },
    { label: "Open Spots", value: String(metrics.openSpots) },
    { label: "Filling Fast", value: String(metrics.fillingFast) },
    { label: "Revenue Potential", value: formatInr(metrics.revenuePotential) },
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
