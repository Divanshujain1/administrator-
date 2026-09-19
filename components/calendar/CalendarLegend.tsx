export default function CalendarLegend() {
  const items = [
    { label: "Booking", className: "border-sky-500/40 bg-sky-500/15 text-sky-200" },
    { label: "Paid / checked in", className: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300" },
    { label: "Pending payment", className: "border-amber-500/40 bg-amber-500/15 text-amber-200" },
    { label: "Block / private", className: "border-border bg-dark2 text-cream-dim" },
    { label: "Event / tournament", className: "border-orange/40 bg-orange-dim text-orange" },
  ];

  return (
    <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap gap-2">
        {items.map((item) => (
          <span
            key={item.label}
            className={`inline-flex items-center rounded border px-2 py-1 text-[10px] font-semibold ${item.className}`}
          >
            {item.label}
          </span>
        ))}
      </div>
      <p className="text-[11px] text-cream-dim">
        Tip: drag a booking to another slot. Click an empty cell for actions.
      </p>
    </div>
  );
}
