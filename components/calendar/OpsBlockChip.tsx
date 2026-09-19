import type { CalendarItem } from "./mockData";

type OpsBlockChipProps = {
  item: CalendarItem;
  selected?: boolean;
  onSelect: (item: CalendarItem) => void;
};

function opsTone(item: CalendarItem): string {
  if (item.kind === "maintenance") return "border-red-500/40 bg-red-500/15";
  if (item.kind === "event") return "border-orange/40 bg-orange-dim";
  return "border-border bg-dark2";
}

function opsLabel(item: CalendarItem): string {
  if (item.kind === "maintenance") return "MAINTENANCE";
  if (item.kind === "event") return "EVENT";
  return "BLOCK";
}

function opsLabelColor(item: CalendarItem): string {
  if (item.kind === "maintenance") return "text-red-300";
  if (item.kind === "event") return "text-orange";
  return "text-cream-dim";
}

export default function OpsBlockChip({ item, selected, onSelect }: OpsBlockChipProps) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onSelect(item);
      }}
      className={[
        "mb-1 w-full rounded-md border px-2 py-1.5 text-left",
        opsTone(item),
        selected ? "ring-2 ring-orange" : "hover:border-orange/50",
      ].join(" ")}
      aria-label={`${opsLabel(item)} ${item.title}`}
    >
      <p className={`text-[9px] font-semibold tracking-[0.08em] uppercase ${opsLabelColor(item)}`}>
        {opsLabel(item)}
      </p>
      <p className="mt-0.5 text-[12px] font-semibold leading-tight text-cream">{item.title}</p>
      <p className="mt-0.5 text-[10px] text-cream-dim">
        {item.startTime}–{item.endTime} · {item.activityType}
      </p>
    </button>
  );
}
