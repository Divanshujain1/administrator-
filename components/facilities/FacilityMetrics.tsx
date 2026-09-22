import type { FacilityMetrics } from "./mockData";

export default function FacilityMetricsStrip({ metrics }: { metrics: FacilityMetrics }) {
  const cards = [
    { label: "Total Facilities", value: String(metrics.total) },
    { label: "Open", value: String(metrics.open) },
    { label: "Closed", value: String(metrics.closed) },
    { label: "Maintenance", value: String(metrics.maintenance) },
    { label: "Available Today", value: String(metrics.availableToday) },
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
