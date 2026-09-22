import { formatInr, type BookingMetrics } from "./mockData";

type BookingMetricsProps = {
  metrics: BookingMetrics;
};

export default function BookingMetrics({ metrics }: BookingMetricsProps) {
  const cards = [
    { label: "Today's Bookings", value: String(metrics.todaysBookings) },
    { label: "Confirmed", value: String(metrics.confirmed) },
    { label: "Pending Payment", value: String(metrics.pendingPayment) },
    { label: "Checked In", value: String(metrics.checkedIn) },
    { label: "Revenue Today", value: formatInr(metrics.revenueToday) },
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
