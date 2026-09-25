"use client";

import Link from "next/link";
import StatusBadge from "./StatusBadge";
import type { TodayBooking } from "./mockData";

type TodayScheduleProps = {
  bookings: TodayBooking[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
};

export default function TodaySchedule({ bookings, selectedId, onSelect }: TodayScheduleProps) {
  return (
    <section className="flex h-full flex-col rounded-xl border border-border bg-dark">
      <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
        <div>
          <h2 className="font-[family-name:var(--font-syne)] text-xl font-bold text-cream">
            Today&apos;s live venue
          </h2>
          <p className="mt-1 text-xs text-cream-dim">Current and upcoming activity</p>
        </div>
        <Link
          href="/calendar"
          className="shrink-0 text-xs font-semibold tracking-wide text-orange uppercase hover:underline"
        >
          Open calendar
        </Link>
      </div>

      <div className="flex-1 divide-y divide-border">
        {bookings.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <p className="font-[family-name:var(--font-syne)] font-bold text-cream">
              No bookings today
            </p>
            <p className="mt-2 text-sm text-cream-dim">
              When sessions are booked, they&apos;ll show up here in order.
            </p>
          </div>
        ) : (
          bookings.map((booking) => {
            const selected = selectedId === booking.id;
            return (
              <button
                key={booking.id}
                type="button"
                onClick={() => onSelect(selected ? null : booking.id)}
                className={[
                  "flex w-full flex-col gap-2 px-5 py-4 text-left transition-colors",
                  selected
                    ? "border-l-2 border-l-orange bg-orange-dim"
                    : "border-l-2 border-l-transparent hover:bg-dark2",
                ].join(" ")}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-[family-name:var(--font-syne)] text-sm font-bold text-cream">
                      {booking.startTime}–{booking.endTime}
                      <span className="text-cream-dim"> · </span>
                      {booking.facilityName}
                    </p>
                    <p className="mt-1 text-xs text-cream-dim">
                      {booking.customer} · {booking.players} players · {booking.source}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <StatusBadge kind="booking" status={booking.status} label={booking.status} />
                    <StatusBadge kind="payment" status={booking.payment} label={booking.payment} />
                  </div>
                </div>

                {selected ? (
                  <div className="rounded-lg border border-border bg-dark px-3 py-2 text-xs text-cream-dim">
                    <p>
                      <span className="text-cream">Summary:</span> {booking.customer} on{" "}
                      {booking.facilityName} ({booking.startTime}–{booking.endTime}). Source:{" "}
                      {booking.source}.
                      {booking.amountDue != null
                        ? ` Amount due: ₹${booking.amountDue.toLocaleString("en-IN")}.`
                        : " Payment clear."}
                    </p>
                    <Link
                      href="/bookings"
                      className="mt-2 inline-block font-semibold text-orange hover:underline"
                      onClick={(e) => e.stopPropagation()}
                    >
                      Open in Bookings →
                    </Link>
                  </div>
                ) : null}
              </button>
            );
          })
        )}
      </div>
    </section>
  );
}
