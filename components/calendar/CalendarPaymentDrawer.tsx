"use client";

import { useEffect, useState } from "react";
import OperateSelect from "@/components/shell/OperateSelect";
import { useBodyScrollLock } from "@/components/shell/useBodyScrollLock";
import { PAYMENT_FILTER_OPTIONS, type CalendarItem, type PaymentStatus } from "./mockData";

const field =
  "w-full rounded-lg border border-border bg-dark2 px-3 py-2 text-sm outline-none focus:border-orange";
const labelCls = "mb-1 block text-[11px] font-semibold tracking-wide text-cream-dim uppercase";

type CalendarPaymentDrawerProps = {
  item: CalendarItem | null;
  onClose: () => void;
  onSave: (payment: PaymentStatus) => void;
};

export default function CalendarPaymentDrawer({
  item,
  onClose,
  onSave,
}: CalendarPaymentDrawerProps) {
  const [payment, setPayment] = useState<PaymentStatus>("Pending");
  useBodyScrollLock(Boolean(item));

  useEffect(() => {
    if (!item) return;
    setPayment(item.payment ?? "Pending");
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [item, onClose]);

  if (!item) return null;

  return (
    <div className="fixed inset-0 z-[90] flex justify-end">
      <button type="button" className="absolute inset-0 scrim" aria-label="Close" onClick={onClose} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="cal-pay-title"
        className="relative z-[91] flex h-full w-full max-w-md flex-col border-l border-border bg-dark"
      >
        <div className="border-b border-border px-5 py-4">
          <h2
            id="cal-pay-title"
            className="font-[family-name:var(--font-syne)] text-xl font-extrabold text-cream"
          >
            Record payment
          </h2>
          <p className="mt-1 text-sm text-cream-dim">
            Current status: {item.payment ?? "Not set"} · local mock only
          </p>
        </div>
        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
          <div>
            <label className={labelCls} htmlFor="cal-pay-status">
              Payment status
            </label>
            <OperateSelect
              id="cal-pay-status"
              className={field}
              value={payment}
              onChange={(v) => setPayment(v as PaymentStatus)}
              options={PAYMENT_FILTER_OPTIONS.map((p) => ({ value: p, label: p }))}
            />
          </div>
        </div>
        <div className="flex gap-2 border-t border-border px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-lg border border-border px-3.5 py-2.5 text-sm font-medium text-cream-dim hover:text-cream"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onSave(payment)}
            className="flex-1 rounded-lg bg-orange px-3.5 py-2.5 text-sm font-bold text-ink hover-accent-lift"
          >
            Update payment
          </button>
        </div>
      </aside>
    </div>
  );
}
