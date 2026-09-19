import type { PaymentStatus } from "./mockData";

const STYLES: Record<PaymentStatus, string> = {
  Paid: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
  "Partially Paid": "border-amber-500/40 bg-amber-500/15 text-amber-200",
  Pending: "border-amber-500/40 bg-amber-500/15 text-amber-200",
  Refunded: "border-border bg-dark2 text-cream-dim",
};

export default function PaymentStatusChip({ status }: { status: PaymentStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded border px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap ${STYLES[status]}`}
    >
      {status}
    </span>
  );
}
