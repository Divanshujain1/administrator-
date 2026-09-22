"use client";

import { useEffect } from "react";
import { useBodyScrollLock } from "@/components/shell/useBodyScrollLock";
import type { CalendarFacility, CalendarItem } from "./mockData";

const DEFERRED_ACTIONS = [
  "Open details",
  "Edit",
  "Move",
  "Duplicate",
  "Collect / record payment",
  "Check in",
  "Convert to open match",
  "Cancel",
  "Reschedule",
  "Add note",
];

type BookingDetailPopoverProps = {
  item: CalendarItem | null;
  facility?: CalendarFacility;
  onClose: () => void;
  onAction: (label: string) => void;
};

export default function BookingDetailPopover({
  item,
  facility,
  onClose,
  onAction,
}: BookingDetailPopoverProps) {
  useBodyScrollLock(Boolean(item));

  useEffect(() => {
    if (!item) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [item, onClose]);

  if (!item) return null;

  const kindLabel =
    item.kind === "booking"
      ? "Booking"
      : item.kind === "maintenance"
        ? "Maintenance"
        : item.kind === "event"
          ? "Event"
          : "Block";

  return (
    <div className="fixed inset-0 z-[80] flex justify-end">
      <button
        type="button"
        className="absolute inset-0 scrim"
        aria-label="Close"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-detail-title"
        className="relative z-[81] flex h-full w-full max-w-md flex-col overflow-y-auto border-l border-border bg-dark p-5"
      >
        <p className="text-[10px] font-semibold tracking-[0.12em] text-orange uppercase">
          {kindLabel}
        </p>
        <h2
          id="booking-detail-title"
          className="mt-1 font-[family-name:var(--font-syne)] text-2xl font-extrabold text-cream"
        >
          {item.title}
        </h2>
        <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
          <div>
            <dt className="text-[11px] font-semibold text-cream-dim uppercase">Time</dt>
            <dd className="font-medium text-cream">
              {item.startTime}–{item.endTime}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-semibold text-cream-dim uppercase">Date</dt>
            <dd className="font-medium text-cream">{item.date}</dd>
          </div>
          <div>
            <dt className="text-[11px] font-semibold text-cream-dim uppercase">Facility</dt>
            <dd className="font-medium text-cream">{facility?.name ?? item.facilityId}</dd>
          </div>
          <div>
            <dt className="text-[11px] font-semibold text-cream-dim uppercase">Activity</dt>
            <dd className="font-medium text-cream">{item.activityType}</dd>
          </div>
          {item.status ? (
            <div>
              <dt className="text-[11px] font-semibold text-cream-dim uppercase">Status</dt>
              <dd className="font-medium text-cream">{item.status}</dd>
            </div>
          ) : null}
          {item.payment ? (
            <div>
              <dt className="text-[11px] font-semibold text-cream-dim uppercase">Payment</dt>
              <dd className="font-medium text-cream">{item.payment}</dd>
            </div>
          ) : null}
          {typeof item.players === "number" ? (
            <div>
              <dt className="text-[11px] font-semibold text-cream-dim uppercase">Players</dt>
              <dd className="font-medium text-cream">{item.players}</dd>
            </div>
          ) : null}
          {item.source ? (
            <div>
              <dt className="text-[11px] font-semibold text-cream-dim uppercase">Source</dt>
              <dd className="font-medium text-cream">{item.source}</dd>
            </div>
          ) : null}
        </dl>
        {item.note ? (
          <p className="mt-3 rounded-lg border border-border bg-dark2 px-3 py-2 text-sm text-cream-dim">
            {item.note}
          </p>
        ) : null}

        {item.kind === "booking" ? (
          <div className="mt-4">
            <p className="mb-2 text-[11px] font-semibold tracking-wide text-cream-dim uppercase">
              Actions
            </p>
            <div className="flex flex-wrap gap-2">
              {DEFERRED_ACTIONS.map((label) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => onAction(label)}
                  className="rounded border border-border bg-dark2 px-2.5 py-1.5 text-xs font-medium text-cream hover:border-orange/40 hover:text-orange"
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full rounded-lg border border-border px-3.5 py-2.5 text-sm font-medium text-cream-dim hover:text-cream"
        >
          Close
        </button>
      </div>
    </div>
  );
}
