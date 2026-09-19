import type { DisplayMatchStatus } from "./mockData";

const STYLES: Record<DisplayMatchStatus, string> = {
  Draft: "border-border bg-dark2 text-cream-dim",
  Open: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
  "Filling Fast": "border-orange/50 bg-orange/15 text-orange",
  Full: "border-sky-500/40 bg-sky-500/15 text-sky-300",
  Live: "border-red-500/40 bg-red-500/15 text-red-300",
  Completed: "border-border bg-dark2 text-cream-dim",
  Cancelled: "border-border bg-dark2 text-cream-dim line-through decoration-cream-dim/60",
};

const DOT: Record<DisplayMatchStatus, string> = {
  Draft: "bg-cream-dim",
  Open: "bg-emerald-400",
  "Filling Fast": "bg-orange",
  Full: "bg-sky-400",
  Live: "bg-red-400",
  Completed: "bg-cream-dim",
  Cancelled: "bg-cream-dim",
};

export default function OpenMatchStatusChip({ status }: { status: DisplayMatchStatus }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap ${STYLES[status]}`}
    >
      <span className={`inline-block size-1.5 rounded-full ${DOT[status]}`} aria-hidden />
      {status}
    </span>
  );
}
