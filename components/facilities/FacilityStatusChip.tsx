import type { FacilityStatus } from "./mockData";

const STYLES: Record<FacilityStatus, string> = {
  Open: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
  Closed: "border-border bg-dark2 text-cream-dim",
  Maintenance: "border-amber-500/40 bg-amber-500/15 text-amber-200",
  Archived: "border-border bg-dark2 text-cream-dim opacity-80",
};

const DOT: Record<FacilityStatus, string> = {
  Open: "bg-emerald-400",
  Closed: "bg-cream-dim",
  Maintenance: "bg-amber-400",
  Archived: "bg-cream-dim",
};

export default function FacilityStatusChip({ status }: { status: FacilityStatus }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap ${STYLES[status]}`}
    >
      <span className={`inline-block size-1.5 rounded-full ${DOT[status]}`} aria-hidden />
      {status}
    </span>
  );
}
