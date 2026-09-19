"use client";

import { useEffect } from "react";
import { useBodyScrollLock } from "@/components/shell/useBodyScrollLock";
import {
  formatInr,
  getMockClosureImpact,
  type Facility,
  type FacilityStatus,
} from "./mockData";

type StatusChangeConfirmProps = {
  facility: Facility | null;
  nextStatus: FacilityStatus | null;
  onCancel: () => void;
  onConfirm: () => void;
};

export default function StatusChangeConfirm({
  facility,
  nextStatus,
  onCancel,
  onConfirm,
}: StatusChangeConfirmProps) {
  const locked =
    Boolean(facility) &&
    (nextStatus === "Closed" || nextStatus === "Maintenance");
  useBodyScrollLock(locked);

  useEffect(() => {
    if (!facility || !nextStatus) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [facility, nextStatus, onCancel]);

  if (!facility || !nextStatus) return null;
  if (nextStatus !== "Closed" && nextStatus !== "Maintenance") return null;

  const impact = getMockClosureImpact(facility.id);
  const title =
    nextStatus === "Maintenance"
      ? `Set ${facility.name} to Maintenance?`
      : `Close ${facility.name}?`;

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
      <button type="button" className="absolute inset-0 bg-black/70" aria-label="Cancel" onClick={onCancel} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="status-confirm-title"
        className="relative z-[91] w-full max-w-md rounded-lg border border-border bg-dark p-5"
      >
        <h2
          id="status-confirm-title"
          className="font-[family-name:var(--font-syne)] text-lg font-extrabold text-cream"
        >
          {title}
        </h2>
        <p className="mt-2 text-sm text-cream-dim">
          This updates facility status in the current session only (mock impact preview).
        </p>
        <div className="mt-4 rounded-lg border border-border bg-dark2 px-3 py-3 text-sm text-cream">
          <p className="text-[11px] font-semibold tracking-wide text-cream-dim uppercase">
            Affected (mock)
          </p>
          <ul className="mt-2 space-y-1">
            <li>{impact.upcomingBookings} upcoming bookings</li>
            <li>{impact.openMatches} open match{impact.openMatches === 1 ? "" : "es"}</li>
            <li>{formatInr(impact.paidValue)} paid value</li>
          </ul>
        </div>
        <div className="mt-5 flex gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 rounded-lg border border-border px-3.5 py-2.5 text-sm font-medium text-cream-dim hover:text-cream"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="flex-1 rounded-lg bg-orange px-3.5 py-2.5 text-sm font-bold text-black hover:bg-[#ff5500]"
          >
            Confirm {nextStatus === "Maintenance" ? "Maintenance" : "Closure"}
          </button>
        </div>
      </div>
    </div>
  );
}
