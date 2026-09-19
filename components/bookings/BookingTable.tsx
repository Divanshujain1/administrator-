"use client";

import { useState } from "react";
import BookingStatusChip from "./BookingStatusChip";
import PaymentStatusChip from "./PaymentStatusChip";
import { formatInr, parseDateKey, type Booking } from "./mockData";

type BookingTableProps = {
  bookings: Booking[];
  selectedId: string | null;
  onView: (booking: Booking) => void;
  onClearFilters: () => void;
  onComingSoon: (label: string) => void;
};

export default function BookingTable({
  bookings,
  selectedId,
  onView,
  onClearFilters,
  onComingSoon,
}: BookingTableProps) {
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  if (bookings.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-dark px-6 py-12 text-center">
        <p className="font-[family-name:var(--font-syne)] text-lg font-extrabold text-cream">
          No bookings found
        </p>
        <p className="mt-2 text-sm text-cream-dim">Try changing your filters or search.</p>
        <button
          type="button"
          onClick={onClearFilters}
          className="mt-4 rounded-[3px] bg-orange px-3.5 py-2 text-xs font-bold tracking-wide text-black uppercase"
        >
          Clear filters
        </button>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-border bg-dark">
      <table className="w-full min-w-[1100px] border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-border bg-dark2 text-[10px] font-semibold tracking-wide text-cream-dim uppercase">
            <th className="px-3 py-2.5">Booking</th>
            <th className="px-3 py-2.5">Customer</th>
            <th className="px-3 py-2.5">Facility</th>
            <th className="px-3 py-2.5">Date & Time</th>
            <th className="px-3 py-2.5">Activity</th>
            <th className="px-3 py-2.5">Status</th>
            <th className="px-3 py-2.5">Payment</th>
            <th className="px-3 py-2.5">Amount</th>
            <th className="px-3 py-2.5">Source</th>
            <th className="px-3 py-2.5">Actions</th>
          </tr>
        </thead>
        <tbody>
          {bookings.map((b) => {
            const dateLabel = parseDateKey(b.date).toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short",
              year: "numeric",
            });
            return (
              <tr
                key={b.id}
                onClick={() => onView(b)}
                className={[
                  "cursor-pointer border-b border-border last:border-b-0 hover:bg-dark2/80",
                  selectedId === b.id ? "bg-orange-dim" : "",
                ].join(" ")}
              >
                <td className="px-3 py-2.5 align-top">
                  <p className="font-semibold text-cream">{b.id}</p>
                  <p className="text-[11px] text-cream-dim">{b.activityType}</p>
                </td>
                <td className="px-3 py-2.5 align-top">
                  <p className="font-medium text-cream">{b.customer.name}</p>
                  <p className="text-[11px] text-cream-dim">{b.customer.phone}</p>
                </td>
                <td className="px-3 py-2.5 align-top">
                  <p className="font-medium text-cream">{b.facilityName}</p>
                  <p className="text-[11px] text-cream-dim">{b.sport}</p>
                </td>
                <td className="px-3 py-2.5 align-top whitespace-nowrap">
                  <p className="font-medium text-cream">{dateLabel}</p>
                  <p className="text-[11px] text-cream-dim">
                    {b.startTime} → {b.endTime}
                  </p>
                </td>
                <td className="px-3 py-2.5 align-top text-cream">{b.sport}</td>
                <td className="px-3 py-2.5 align-top">
                  <BookingStatusChip status={b.status} />
                </td>
                <td className="px-3 py-2.5 align-top">
                  <PaymentStatusChip status={b.paymentStatus} />
                </td>
                <td className="px-3 py-2.5 align-top font-medium text-cream whitespace-nowrap">
                  {formatInr(b.totalAmount)}
                </td>
                <td className="px-3 py-2.5 align-top text-cream-dim">{b.source}</td>
                <td className="relative px-3 py-2.5 align-top" onClick={(e) => e.stopPropagation()}>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onView(b)}
                      className="rounded border border-border px-2 py-1 text-[11px] font-semibold text-cream hover:border-orange/40 hover:text-orange"
                    >
                      View
                    </button>
                    <button
                      type="button"
                      aria-label="More actions"
                      onClick={() => setOpenMenuId(openMenuId === b.id ? null : b.id)}
                      className="rounded border border-border px-2 py-1 text-[11px] font-semibold text-cream hover:border-orange/40"
                    >
                      ⋯
                    </button>
                  </div>
                  {openMenuId === b.id ? (
                    <div className="absolute top-10 right-3 z-20 w-40 rounded-lg border border-border bg-dark2 p-1 shadow-lg">
                      {["Duplicate", "Reschedule", "Print receipt"].map((label) => (
                        <button
                          key={label}
                          type="button"
                          className="block w-full rounded px-2 py-1.5 text-left text-xs text-cream hover:bg-black/40"
                          onClick={() => {
                            setOpenMenuId(null);
                            onComingSoon(label);
                          }}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
