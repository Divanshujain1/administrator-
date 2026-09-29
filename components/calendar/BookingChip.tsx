import type { CalendarItem } from "./mockData";

type BookingChipProps = {
  item: CalendarItem;
  selected?: boolean;
  onSelect: (item: CalendarItem) => void;
  onDragStart: (item: CalendarItem) => void;
};

function chipTone(item: CalendarItem): string {
  if (item.status === "Cancelled") {
    return "border-red-500/40 bg-red-500/10 opacity-70";
  }
  if (item.status === "Checked in" || item.payment === "Paid") {
    return "border-emerald-500/40 bg-emerald-500/15";
  }
  if (item.payment === "Pending" || item.payment === "Partial") {
    return "border-amber-500/40 bg-amber-500/15";
  }
  return "border-sky-500/40 bg-sky-500/15";
}

export default function BookingChip({
  item,
  selected,
  onSelect,
  onDragStart,
}: BookingChipProps) {
  return (
    <button
      type="button"
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", item.id);
        e.dataTransfer.effectAllowed = "move";
        onDragStart(item);
      }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(item);
      }}
      className={[
        "mb-1 w-full rounded-md border px-2 py-1.5 text-left transition-colors",
        chipTone(item),
        selected ? "ring-2 ring-orange" : "hover:border-orange/50",
      ].join(" ")}
      aria-label={`Booking ${item.title} ${item.startTime} to ${item.endTime}`}
    >
      <div className="flex items-start justify-between gap-1">
        <span className="text-[12px] font-semibold leading-tight text-cream">{item.title}</span>
        <span className="text-[11px] text-cream-dim" aria-hidden>
          ⋯
        </span>
      </div>
      <p className="mt-0.5 text-[10px] text-cream-dim">
        {item.startTime}–{item.endTime} · {item.activityType}
      </p>
      <div className="mt-1 flex flex-wrap gap-1">
        {item.payment && item.payment !== "Paid" ? (
          <span className="rounded border border-amber-500/30 bg-dark2/80 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-amber-200">
            {item.payment === "Partial" ? "Partial" : "Unpaid"}
          </span>
        ) : null}
        {item.status ? (
          <span className="rounded border border-border bg-dark2/80 px-1.5 py-0.5 text-[9px] font-semibold text-cream-dim">
            {item.status}
          </span>
        ) : null}
        {typeof item.players === "number" ? (
          <span className="rounded border border-border bg-dark2/80 px-1.5 py-0.5 text-[9px] font-semibold text-cream-dim">
            {item.players} players
          </span>
        ) : null}
      </div>
    </button>
  );
}
