"use client";

import { useEffect } from "react";
import { useBodyScrollLock } from "@/components/shell/useBodyScrollLock";
import { formatInr, outstandingAmount, parseDateKey, type Booking } from "./mockData";

type BookingReceiptDrawerProps = {
  booking: Booking | null;
  venueName: string;
  onClose: () => void;
};

export default function BookingReceiptDrawer({
  booking,
  venueName,
  onClose,
}: BookingReceiptDrawerProps) {
  useBodyScrollLock(Boolean(booking));

  useEffect(() => {
    if (!booking) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [booking, onClose]);

  if (!booking) return null;

  const dateLabel = parseDateKey(booking.date).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  return (
    <div className="fixed inset-0 z-[90] flex justify-end">
      <button type="button" className="absolute inset-0 scrim" aria-label="Close" onClick={onClose} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="bk-receipt-title"
        className="relative z-[91] flex h-full w-full max-w-md flex-col border-l border-border bg-dark"
      >
        <div className="border-b border-border px-5 py-4">
          <h2
            id="bk-receipt-title"
            className="font-[family-name:var(--font-syne)] text-xl font-extrabold text-cream"
          >
            Receipt
          </h2>
          <p className="mt-1 text-sm text-cream-dim">{booking.id}</p>
        </div>
        <div id="booking-receipt" className="flex-1 space-y-3 overflow-y-auto px-5 py-4 text-sm">
          <p className="font-[family-name:var(--font-syne)] text-lg font-extrabold text-cream">
            {venueName}
          </p>
          <dl className="grid grid-cols-2 gap-2">
            <div>
              <dt className="text-[10px] text-cream-dim uppercase">Customer</dt>
              <dd className="text-cream">{booking.customer.name}</dd>
            </div>
            <div>
              <dt className="text-[10px] text-cream-dim uppercase">Phone</dt>
              <dd className="text-cream">{booking.customer.phone}</dd>
            </div>
            <div>
              <dt className="text-[10px] text-cream-dim uppercase">Facility</dt>
              <dd className="text-cream">{booking.facilityName}</dd>
            </div>
            <div>
              <dt className="text-[10px] text-cream-dim uppercase">When</dt>
              <dd className="text-cream">
                {dateLabel} · {booking.startTime}–{booking.endTime}
              </dd>
            </div>
            <div>
              <dt className="text-[10px] text-cream-dim uppercase">Total</dt>
              <dd className="text-cream">{formatInr(booking.totalAmount)}</dd>
            </div>
            <div>
              <dt className="text-[10px] text-cream-dim uppercase">Paid</dt>
              <dd className="text-cream">{formatInr(booking.paidAmount)}</dd>
            </div>
            <div>
              <dt className="text-[10px] text-cream-dim uppercase">Outstanding</dt>
              <dd className="text-cream">{formatInr(outstandingAmount(booking))}</dd>
            </div>
            <div>
              <dt className="text-[10px] text-cream-dim uppercase">Payment</dt>
              <dd className="text-cream">{booking.paymentStatus}</dd>
            </div>
          </dl>
        </div>
        <div className="flex gap-2 border-t border-border px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-lg border border-border px-3.5 py-2.5 text-sm font-medium text-cream-dim hover:text-cream"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="flex-1 rounded-lg bg-orange px-3.5 py-2.5 text-sm font-bold text-ink hover-accent-lift"
          >
            Print receipt
          </button>
        </div>
      </aside>
    </div>
  );
}
