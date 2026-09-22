import { formatInr, type GrowthStudioMetrics } from "./mockData";

export default function GrowthStudioMetricsStrip({
  metrics,
}: {
  metrics: GrowthStudioMetrics;
}) {
  const cards = [
    {
      label: "Occupancy",
      value: `${metrics.occupancyPct}%`,
      hint: `${metrics.bookedSlots}/${metrics.availableSlots} slots`,
    },
    { label: "Revenue", value: formatInr(metrics.revenue), hint: "This period" },
    { label: "New Customers", value: String(metrics.newCustomers), hint: "Attributed" },
    { label: "Repeat Rate", value: `${metrics.repeatRatePct}%`, hint: "Returning players" },
    {
      label: "Growth Credits",
      value: String(metrics.creditBalance),
      hint: "Available balance",
    },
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
          <p className="mt-1 text-[11px] text-cream-dim">{card.hint}</p>
        </div>
      ))}
    </div>
  );
}
