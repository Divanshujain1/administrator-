import type { CampaignStatus } from "./mockData";

const STYLES: Record<CampaignStatus, string> = {
  Draft: "border-border bg-dark2 text-cream-dim",
  Scheduled: "border-sky-500/40 bg-sky-500/15 text-sky-300",
  Active: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
  Paused: "border-amber-500/40 bg-amber-500/15 text-amber-200",
  Completed: "border-border bg-dark2 text-cream",
  Cancelled: "border-rose-500/40 bg-rose-500/15 text-rose-300",
};

const DOT: Record<CampaignStatus, string> = {
  Draft: "bg-cream-dim",
  Scheduled: "bg-sky-400",
  Active: "bg-emerald-400",
  Paused: "bg-amber-400",
  Completed: "bg-cream",
  Cancelled: "bg-rose-400",
};

export default function CampaignStatusChip({ status }: { status: CampaignStatus }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap ${STYLES[status]}`}
    >
      <span className={`inline-block size-1.5 rounded-full ${DOT[status]}`} aria-hidden />
      {status}
    </span>
  );
}
