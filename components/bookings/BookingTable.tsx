"use client";

import { useState } from "react";
import BookingStatusChip from "./BookingStatusChip";
import { formatInr, parseDateKey, type Booking } from "./mockData";

type BookingTableProps = {
  bookings: Booking[];
  selectedId: string | null;
  onView: (booking: Booking) => void;
  onClearFilters: () => void;
  onMenuAction: (label: string, booking: Booking) => void;
};

export default function BookingTable({
  bookings,
  selectedId,
  onView,
  onClearFilters,
  onMenuAction,
}: BookingTableProps) {
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  if (bookings.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-dark px-6 py-12 text-center">
        <p className="font-[family-name:var(--font-syne)] text-xl font-extrabold text-cream">
          No bookings found
        </p>
        <p className="mt-2 text-sm text-cream-dim">Try changing your filters or search.</p>
        <button
          type="button"
          onClick={onClearFilters}
          className="mt-4 rounded-[3px] bg-orange px-3.5 py-2 text-xs font-bold tracking-wide text-ink uppercase hover-accent-lift"
        >
          Clear filters
        </button>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-border bg-dark">
      <table className="w-full min-w-[720px] border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-border bg-dark2 text-[10px] font-semibold tracking-wide text-cream-dim uppercase">
            <th className="px-3 py-2.5">Customer</th>
            <th className="px-3 py-2.5">Facility</th>
            <th className="px-3 py-2.5">When</th>
            <th className="px-3 py-2.5">Status</th>
            <th className="px-3 py-2.5">Amount</th>
            <th className="px-3 py-2.5">Actions</th>
          </tr>
        </thead>
        <tbody>
          {bookings.map((b) => {
            const dateLabel = parseDateKey(b.date).toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short",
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
                <td className="px-3 py-3">
                  <p className="font-semibold text-cream">{b.customer.name}</p>
                </td>
                <td className="px-3 py-3">
                  <p className="font-semibold text-cream">{b.facilityName}</p>
                </td>
                <td className="px-3 py-3 whitespace-nowrap">
                  <p className="font-semibold text-cream">
                    {dateLabel} · {b.startTime}
                  </p>
                </td>
                <td className="px-3 py-3">
                  <BookingStatusChip status={b.status} />
                </td>
                <td className="px-3 py-3 whitespace-nowrap">
                  <p className="font-semibold text-cream">{formatInr(b.totalAmount)}</p>
                </td>
                <td
                  className="relative px-3 py-3"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onView(b)}
                      className="rounded border border-border px-2.5 py-1 text-[11px] font-semibold text-cream hover:border-orange/40 hover:text-orange"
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
                    <div className="absolute top-11 right-3 z-20 w-40 rounded-lg border border-border bg-dark2 p-1 shadow-lg">
                      {["Duplicate", "Reschedule", "Print receipt"].map((label) => (
                        <button
                          key={label}
                          type="button"
                          className="block w-full rounded px-2 py-1.5 text-left text-xs text-cream hover:bg-dark2"
                          onClick={() => {
                            setOpenMenuId(null);
                            onMenuAction(label, b);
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
