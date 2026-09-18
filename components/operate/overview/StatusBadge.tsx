import type { BookingStatus, FacilityStatus, OperatingStatus, PaymentStatus } from "./mockData";

type BadgeKind = "operating" | "booking" | "payment" | "facility" | "severity";

type StatusBadgeProps = {
  label: string;
  kind?: BadgeKind;
  status?: OperatingStatus | BookingStatus | PaymentStatus | FacilityStatus | "critical" | "warning" | "info";
};

function toneClasses(kind: BadgeKind, status?: string) {
  if (kind === "operating") {
    if (status === "Open") return "bg-emerald-500/15 text-emerald-400 border-emerald-500/30";
    if (status === "Closed" || status === "Temporarily closed")
      return "bg-red-500/15 text-red-400 border-red-500/30";
    return "bg-amber-500/15 text-amber-400 border-amber-500/30";
  }

  if (kind === "booking") {
    if (status === "Checked in") return "bg-sky-500/15 text-sky-300 border-sky-500/30";
    if (status === "Confirmed") return "bg-orange-dim text-orange border-orange/30";
    if (status === "Cancelled") return "bg-red-500/15 text-red-400 border-red-500/30";
    return "bg-dark text-cream-dim border-border";
  }

  if (kind === "payment") {
    if (status === "Paid") return "bg-emerald-500/15 text-emerald-400 border-emerald-500/30";
    if (status === "Partial") return "bg-amber-500/15 text-amber-400 border-amber-500/30";
    return "bg-orange-dim text-orange border-orange/30";
  }

  if (kind === "facility") {
    if (status === "Available") return "bg-emerald-500/15 text-emerald-400 border-emerald-500/30";
    if (status === "Occupied" || status === "Reserved")
      return "bg-orange-dim text-orange border-orange/30";
    if (status === "Maintenance") return "bg-amber-500/15 text-amber-400 border-amber-500/30";
    return "bg-red-500/15 text-red-400 border-red-500/30";
  }

  // severity
  if (status === "critical") return "bg-red-500/15 text-red-400 border-red-500/30";
  if (status === "warning") return "bg-amber-500/15 text-amber-400 border-amber-500/30";
  return "bg-orange-dim text-orange border-orange/30";
}

function dotClass(kind: BadgeKind, status?: string) {
  if (kind === "operating" && status === "Open") return "bg-emerald-400";
  if (kind === "operating" && (status === "Closed" || status === "Temporarily closed"))
    return "bg-red-400";
  if (kind === "operating") return "bg-amber-400";
  if (kind === "severity" && status === "critical") return "bg-red-400";
  if (kind === "severity" && status === "warning") return "bg-amber-400";
  if (kind === "severity") return "bg-orange";
  if (kind === "booking" && status === "Checked in") return "bg-sky-300";
  if (kind === "booking" && status === "Cancelled") return "bg-red-400";
  if (kind === "facility" && status === "Available") return "bg-emerald-400";
  if (kind === "facility" && status === "Maintenance") return "bg-amber-400";
  if (kind === "facility" && status === "Closed") return "bg-red-400";
  return "bg-orange";
}

export default function StatusBadge({ label, kind = "booking", status }: StatusBadgeProps) {
  return (
    <span
      className={[
        "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-semibold tracking-wide uppercase",
        toneClasses(kind, status),
      ].join(" ")}
    >
      <span className={["h-1.5 w-1.5 shrink-0 rounded-full", dotClass(kind, status)].join(" ")} />
      {label}
    </span>
  );
}
