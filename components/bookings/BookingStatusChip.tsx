import type { BookingStatus } from "./mockData";

const STYLES: Record<BookingStatus, string> = {
  Draft: "border-border bg-dark2 text-cream-dim",
  Hold: "border-amber-500/40 bg-amber-500/15 text-amber-200",
  Pending: "border-amber-500/40 bg-amber-500/15 text-amber-200",
  Confirmed: "border-sky-500/40 bg-sky-500/15 text-sky-200",
  "Checked In": "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
  "In Progress": "border-orange/40 bg-orange-dim text-orange",
  Completed: "border-border bg-dark2 text-cream-dim",
  Cancelled: "border-red-500/40 bg-red-500/15 text-red-300",
  "No Show": "border-red-500/40 bg-red-500/15 text-red-300",
};

export default function BookingStatusChip({ status }: { status: BookingStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded border px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap ${STYLES[status]}`}
    >
      {status}
    </span>
  );
}
