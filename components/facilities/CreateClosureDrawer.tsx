"use client";

import { useEffect, useState } from "react";
import OperateSelect from "@/components/shell/OperateSelect";
import { useBodyScrollLock } from "@/components/shell/useBodyScrollLock";
import { formatDateKey, type Facility, type FacilityClosure } from "./mockData";

const field =
  "w-full rounded-lg border border-border bg-dark2 px-3 py-2 text-sm outline-none focus:border-orange";
const inputField =
  "w-full rounded-lg border border-border bg-dark2 px-3 py-2 text-sm text-cream outline-none accent-orange focus:border-orange";
const labelCls = "mb-1 block text-[11px] font-semibold tracking-wide text-cream-dim uppercase";

type CreateClosureDrawerProps = {
  open: boolean;
  facilities: Facility[];
  defaultFacilityId: string;
  onClose: () => void;
  onCreate: (draft: Omit<FacilityClosure, "id">) => void;
};

export default function CreateClosureDrawer({
  open,
  facilities,
  defaultFacilityId,
  onClose,
  onCreate,
}: CreateClosureDrawerProps) {
  const [facilityId, setFacilityId] = useState("");
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("12:00");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  useBodyScrollLock(open);

  useEffect(() => {
    if (!open) return;
    setFacilityId(defaultFacilityId || facilities[0]?.id || "");
    setDate(formatDateKey(new Date()));
    setStartTime("09:00");
    setEndTime("12:00");
    setReason("");
    setError(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, defaultFacilityId, facilities, onClose]);

  if (!open) return null;

  function submit() {
    if (!facilityId) {
      setError("Facility is required.");
      return;
    }
    if (!date) {
      setError("Date is required.");
      return;
    }
    if (!startTime || !endTime || startTime >= endTime) {
      setError("Start time must be before end time.");
      return;
    }
    if (!reason.trim()) {
      setError("Reason is required.");
      return;
    }
    onCreate({
      facilityId,
      date,
      startTime,
      endTime,
      reason: reason.trim(),
    });
  }

  return (
    <div className="fixed inset-0 z-[90] flex justify-end">
      <button type="button" className="absolute inset-0 scrim" aria-label="Close" onClick={onClose} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="fac-closure-title"
        className="relative z-[91] flex h-full w-full max-w-md flex-col border-l border-border bg-dark"
      >
        <div className="border-b border-border px-5 py-4">
          <h2
            id="fac-closure-title"
            className="font-[family-name:var(--font-syne)] text-xl font-extrabold text-cream"
          >
            Create closure
          </h2>
          <p className="mt-1 text-sm text-cream-dim">
            Marks a local closure window. Existing bookings are not cancelled.
          </p>
        </div>
        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
          {error ? (
            <p className="rounded-lg border border-red-500/40 bg-red-500/15 px-3 py-2 text-sm text-red-300">
              {error}
            </p>
          ) : null}
          <div>
            <label className={labelCls} htmlFor="cl-facility">
              Facility
            </label>
            <OperateSelect
              id="cl-facility"
              className={field}
              value={facilityId}
              onChange={setFacilityId}
              options={facilities.map((f) => ({ value: f.id, label: f.name }))}
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="cl-date">
              Date
            </label>
            <input
              id="cl-date"
              type="date"
              className={inputField}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls} htmlFor="cl-start">
                Start
              </label>
              <input
                id="cl-start"
                type="time"
                className={inputField}
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
              />
            </div>
            <div>
              <label className={labelCls} htmlFor="cl-end">
                End
              </label>
              <input
                id="cl-end"
                type="time"
                className={inputField}
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className={labelCls} htmlFor="cl-reason">
              Reason
            </label>
            <input
              id="cl-reason"
              className={inputField}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Flooring repair"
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
            onClick={submit}
            className="flex-1 rounded-lg bg-orange px-3.5 py-2.5 text-sm font-bold text-ink hover-accent-lift"
          >
            Create closure
          </button>
        </div>
      </aside>
    </div>
  );
}
