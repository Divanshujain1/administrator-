"use client";

import { useEffect } from "react";
import { useBodyScrollLock } from "@/components/shell/useBodyScrollLock";
import FacilityStatusChip from "./FacilityStatusChip";
import {
  WEEKDAYS,
  WEEKDAY_LABELS,
  formatDayHours,
  formatInr,
  todayAvailabilityLabel,
  todayWeekday,
  type Facility,
  type FacilityClosure,
  type FacilityStatus,
} from "./mockData";

type FacilityDetailDrawerProps = {
  facility: Facility | null;
  closures: FacilityClosure[];
  onClose: () => void;
  onEdit: () => void;
  onRequestStatus: (status: FacilityStatus) => void;
  onCreateClosure: () => void;
  onArchive: () => void;
};

export default function FacilityDetailDrawer({
  facility,
  closures,
  onClose,
  onEdit,
  onRequestStatus,
  onCreateClosure,
  onArchive,
}: FacilityDetailDrawerProps) {
  useBodyScrollLock(Boolean(facility));

  useEffect(() => {
    if (!facility) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [facility, onClose]);

  if (!facility) return null;

  const day = todayWeekday();

  return (
    <div className="fixed inset-0 z-[80] flex justify-end">
      <button type="button" className="absolute inset-0 scrim" aria-label="Close" onClick={onClose} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="facility-drawer-title"
        className="relative z-[81] flex h-full w-full max-w-md flex-col border-l border-border bg-dark"
      >
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div>
            <p className="text-[10px] font-semibold tracking-wide text-orange uppercase">Facility</p>
            <h2
              id="facility-drawer-title"
              className="mt-1 font-[family-name:var(--font-syne)] text-2xl font-extrabold text-cream"
            >
              {facility.name}
            </h2>
            <p className="mt-0.5 text-sm text-cream-dim">{facility.code}</p>
            <div className="mt-2">
              <FacilityStatusChip status={facility.status} />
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
              Overview
            </h3>
            <dl className="grid grid-cols-2 gap-2">
              <div>
                <dt className="text-[10px] text-cream-dim uppercase">Sport</dt>
                <dd className="text-cream">{facility.sport}</dd>
              </div>
              <div>
                <dt className="text-[10px] text-cream-dim uppercase">Type</dt>
                <dd className="text-cream">{facility.type}</dd>
              </div>
              <div>
                <dt className="text-[10px] text-cream-dim uppercase">Environment</dt>
                <dd className="text-cream">{facility.environment}</dd>
              </div>
              <div>
                <dt className="text-[10px] text-cream-dim uppercase">Capacity</dt>
                <dd className="text-cream">{facility.capacity}</dd>
              </div>
            </dl>
            <p className="mt-3 text-cream-dim">{facility.description}</p>
          </section>

          <section>
            <h3 className="mb-2 text-[11px] font-semibold tracking-wide text-cream-dim uppercase">
              Operating hours
            </h3>
            <ul className="space-y-1">
              {WEEKDAYS.map((d) => (
                <li key={d} className="flex justify-between gap-3 text-cream">
                  <span className="text-cream-dim">{WEEKDAY_LABELS[d]}</span>
                  <span>{formatDayHours(facility.operatingHours[d])}</span>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h3 className="mb-2 text-[11px] font-semibold tracking-wide text-cream-dim uppercase">
              Pricing (informational)
            </h3>
            <dl className="grid grid-cols-3 gap-2">
              <div>
                <dt className="text-[10px] text-cream-dim uppercase">Base</dt>
                <dd className="text-cream">{formatInr(facility.basePrice)}/hr</dd>
              </div>
              <div>
                <dt className="text-[10px] text-cream-dim uppercase">Peak</dt>
                <dd className="text-cream">{formatInr(facility.peakPrice)}/hr</dd>
              </div>
              <div>
                <dt className="text-[10px] text-cream-dim uppercase">Off-peak</dt>
                <dd className="text-cream">{formatInr(facility.offPeakPrice)}/hr</dd>
              </div>
            </dl>
          </section>

          <section>
            <h3 className="mb-2 text-[11px] font-semibold tracking-wide text-cream-dim uppercase">
              Today
            </h3>
            <p className="text-cream">Status: {facility.status}</p>
            <p className="text-cream-dim">Hours: {formatDayHours(facility.operatingHours[day])}</p>
            <p className="text-cream">Availability: {todayAvailabilityLabel(facility)}</p>
          </section>

          {closures.length > 0 ? (
            <section>
              <h3 className="mb-2 text-[11px] font-semibold tracking-wide text-cream-dim uppercase">
                Closures
              </h3>
              <ul className="space-y-2">
                {closures.map((c) => (
                  <li
                    key={c.id}
                    className="rounded-lg border border-border bg-dark2 px-3 py-2 text-cream"
                  >
                    <p className="font-medium">{c.reason}</p>
                    <p className="text-[11px] text-cream-dim">
                      {c.date} · {c.startTime}–{c.endTime}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>

        <div className="space-y-2 border-t border-border px-5 py-4">
          <p className="text-[11px] font-semibold tracking-wide text-cream-dim uppercase">Actions</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onEdit}
              className="rounded border border-border bg-dark2 px-2.5 py-1.5 text-xs font-semibold text-cream hover:border-orange/40 hover:text-orange"
            >
              Edit Facility
            </button>
            {(["Open", "Closed", "Maintenance"] as FacilityStatus[]).map((s) => (
              <button
                key={s}
                type="button"
                disabled={facility.status === s}
                onClick={() => onRequestStatus(s)}
                className="rounded border border-border bg-dark2 px-2.5 py-1.5 text-xs font-semibold text-cream hover:border-orange/40 hover:text-orange disabled:opacity-40"
              >
                Set {s}
              </button>
            ))}
            <button
              type="button"
              onClick={onCreateClosure}
              className="rounded border border-border bg-dark2 px-2.5 py-1.5 text-xs font-semibold text-cream hover:border-orange/40 hover:text-orange"
            >
              Create Closure
            </button>
            <button
              type="button"
              disabled={facility.status === "Archived"}
              onClick={onArchive}
              className="rounded border border-border bg-dark2 px-2.5 py-1.5 text-xs font-semibold text-cream hover:border-orange/40 hover:text-orange disabled:opacity-40"
            >
              Archive
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}
