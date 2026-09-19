"use client";

import { useEffect } from "react";
import { useBodyScrollLock } from "@/components/shell/useBodyScrollLock";
import BookingStatusChip from "./BookingStatusChip";
import PaymentStatusChip from "./PaymentStatusChip";
import {
  formatInr,
  outstandingAmount,
  parseDateKey,
  type Booking,
} from "./mockData";

type BookingDetailDrawerProps = {
  booking: Booking | null;
  onClose: () => void;
  onAction: (action: string) => void;
  onComingSoon: (label: string) => void;
};

function actionsFor(booking: Booking): string[] {
  switch (booking.status) {
    case "Pending":
    case "Hold":
    case "Draft":
      return ["Confirm Booking", "Record Payment", "Cancel"];
    case "Confirmed":
      return ["Check In", "Record Payment", "Reschedule", "Cancel"];
    case "Checked In":
      return ["Start Session"];
    case "In Progress":
      return ["Complete Booking"];
    case "Completed":
      return ["View Payment", "View Customer"];
    case "Cancelled":
      return ["View Details", "Restore / Reschedule"];
    case "No Show":
      return ["View Details", "Reschedule"];
    default:
      return [];
  }
}

export default function BookingDetailDrawer({
  booking,
  onClose,
  onAction,
  onComingSoon,
}: BookingDetailDrawerProps) {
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
  const createdLabel = new Date(booking.createdAt).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const actions = actionsFor(booking);

  return (
    <div className="fixed inset-0 z-[80] flex justify-end">
      <button
        type="button"
        className="absolute inset-0 bg-black/70"
        aria-label="Close drawer"
        onClick={onClose}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-drawer-title"
        className="relative z-[81] flex h-full w-full max-w-md flex-col border-l border-border bg-dark"
      >
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div>
            <p className="text-[10px] font-semibold tracking-wide text-orange uppercase">Booking</p>
            <h2
              id="booking-drawer-title"
              className="mt-1 font-[family-name:var(--font-syne)] text-xl font-extrabold text-cream"
            >
              {booking.id}
            </h2>
            <div className="mt-2">
              <BookingStatusChip status={booking.status} />
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-border px-2 py-1 text-sm text-cream-dim hover:text-cream"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4 text-sm">
          <section>
            <h3 className="mb-2 text-[11px] font-semibold tracking-wide text-cream-dim uppercase">
              Customer
            </h3>
            <p className="font-semibold text-cream">{booking.customer.name}</p>
            <p className="text-cream-dim">{booking.customer.phone}</p>
            <p className="text-cream-dim">{booking.customer.email}</p>
            <button
              type="button"
              onClick={() => onComingSoon("View customer")}
              className="mt-2 text-xs font-semibold text-orange hover:underline"
            >
              View customer
            </button>
          </section>

          <section>
            <h3 className="mb-2 text-[11px] font-semibold tracking-wide text-cream-dim uppercase">
              Booking
            </h3>
            <dl className="grid grid-cols-2 gap-2">
              <div>
                <dt className="text-[10px] text-cream-dim uppercase">Facility</dt>
                <dd className="text-cream">{booking.facilityName}</dd>
              </div>
              <div>
                <dt className="text-[10px] text-cream-dim uppercase">Activity</dt>
                <dd className="text-cream">
                  {booking.sport} · {booking.activityType}
                </dd>
              </div>
              <div>
                <dt className="text-[10px] text-cream-dim uppercase">Date</dt>
                <dd className="text-cream">{dateLabel}</dd>
              </div>
              <div>
                <dt className="text-[10px] text-cream-dim uppercase">Time</dt>
                <dd className="text-cream">
                  {booking.startTime}–{booking.endTime}
                </dd>
              </div>
              <div>
                <dt className="text-[10px] text-cream-dim uppercase">Duration</dt>
                <dd className="text-cream">{booking.durationMinutes} min</dd>
              </div>
              <div>
                <dt className="text-[10px] text-cream-dim uppercase">Players</dt>
                <dd className="text-cream">{booking.players}</dd>
              </div>
            </dl>
          </section>

          <section>
            <h3 className="mb-2 text-[11px] font-semibold tracking-wide text-cream-dim uppercase">
              Payment
            </h3>
            <div className="mb-2">
              <PaymentStatusChip status={booking.paymentStatus} />
            </div>
            <dl className="grid grid-cols-2 gap-2">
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
                <dt className="text-[10px] text-cream-dim uppercase">Method</dt>
                <dd className="text-cream">UPI / Cash (mock)</dd>
              </div>
            </dl>
          </section>

          <section>
            <h3 className="mb-2 text-[11px] font-semibold tracking-wide text-cream-dim uppercase">
              Source
            </h3>
            <p className="text-cream">{booking.source}</p>
          </section>

          {booking.notes ? (
            <section>
              <h3 className="mb-2 text-[11px] font-semibold tracking-wide text-cream-dim uppercase">
                Notes
              </h3>
              <p className="rounded-lg border border-border bg-dark2 px-3 py-2 text-cream-dim">
                {booking.notes}
              </p>
            </section>
          ) : null}

          <section>
            <h3 className="mb-2 text-[11px] font-semibold tracking-wide text-cream-dim uppercase">
              Metadata
            </h3>
            <p className="text-cream-dim">Created {createdLabel}</p>
            <p className="text-cream-dim">By {booking.createdBy}</p>
          </section>
        </div>

        <div className="border-t border-border px-5 py-4">
          <p className="mb-2 text-[11px] font-semibold tracking-wide text-cream-dim uppercase">
            Actions
          </p>
          <div className="flex flex-wrap gap-2">
            {actions.map((action) => {
              const comingSoon =
                action === "Reschedule" ||
                action === "Restore / Reschedule" ||
                action === "View Customer" ||
                action === "View Payment" ||
                action === "View Details";
              return (
                <button
                  key={action}
                  type="button"
                  onClick={() => (comingSoon ? onComingSoon(action) : onAction(action))}
                  className="rounded border border-border bg-dark2 px-2.5 py-1.5 text-xs font-semibold text-cream hover:border-orange/40 hover:text-orange"
                >
                  {action}
                </button>
              );
            })}
          </div>
        </div>
      </aside>
    </div>
  );
}
