"use client";

import { useEffect, useState } from "react";
import OperateSelect from "@/components/shell/OperateSelect";
import { useBodyScrollLock } from "@/components/shell/useBodyScrollLock";
import type { CalendarFacility, CalendarItem } from "./mockData";

const field =
  "w-full rounded-lg border border-border bg-dark2 px-3 py-2 text-sm outline-none focus:border-orange";
const inputField =
  "w-full rounded-lg border border-border bg-dark2 px-3 py-2 text-sm text-cream outline-none accent-orange focus:border-orange";
const labelCls = "mb-1 block text-[11px] font-semibold tracking-wide text-cream-dim uppercase";

type CalendarRescheduleDrawerProps = {
  item: CalendarItem | null;
  facilities: CalendarFacility[];
  mode: "move" | "duplicate";
  onClose: () => void;
  onSave: (next: { date: string; startTime: string; endTime: string; facilityId: string }) => void;
};

export default function CalendarRescheduleDrawer({
  item,
  facilities,
  mode,
  onClose,
  onSave,
}: CalendarRescheduleDrawerProps) {
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [facilityId, setFacilityId] = useState("");
  const [error, setError] = useState<string | null>(null);
  useBodyScrollLock(Boolean(item));

  useEffect(() => {
    if (!item) return;
    setDate(item.date);
    setStartTime(item.startTime);
    setEndTime(item.endTime);
    setFacilityId(item.facilityId);
    setError(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [item, onClose]);

  if (!item) return null;

  function submit() {
    if (!date || !startTime || !endTime || !facilityId) {
      setError("Date, time, and facility are required.");
      return;
    }
    if (startTime >= endTime) {
      setError("Start time must be before end time.");
      return;
    }
    onSave({ date, startTime, endTime, facilityId });
  }

  const title = mode === "duplicate" ? "Duplicate booking" : "Move / reschedule";
  const action = mode === "duplicate" ? "Duplicate" : "Save";

  return (
    <div className="fixed inset-0 z-[90] flex justify-end">
      <button type="button" className="absolute inset-0 scrim" aria-label="Close" onClick={onClose} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="cal-reschedule-title"
        className="relative z-[91] flex h-full w-full max-w-md flex-col border-l border-border bg-dark"
      >
        <div className="border-b border-border px-5 py-4">
          <h2
            id="cal-reschedule-title"
            className="font-[family-name:var(--font-syne)] text-xl font-extrabold text-cream"
          >
            {title}
          </h2>
          <p className="mt-1 text-sm text-cream-dim">{item.title}</p>
        </div>
        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
          {error ? (
            <p className="rounded-lg border border-red-500/40 bg-red-500/15 px-3 py-2 text-sm text-red-300">
              {error}
            </p>
          ) : null}
          <div>
            <label className={labelCls} htmlFor="cal-move-facility">
              Facility
            </label>
            <OperateSelect
              id="cal-move-facility"
              className={field}
              value={facilityId}
              onChange={setFacilityId}
              options={facilities.map((f) => ({ value: f.id, label: f.name }))}
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="cal-move-date">
              Date
            </label>
            <input
              id="cal-move-date"
              type="date"
              className={inputField}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls} htmlFor="cal-move-start">
                Start
              </label>
              <input
                id="cal-move-start"
                type="time"
                className={inputField}
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
              />
            </div>
            <div>
              <label className={labelCls} htmlFor="cal-move-end">
                End
              </label>
              <input
                id="cal-move-end"
                type="time"
                className={inputField}
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
              />
            </div>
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
            {action}
          </button>
        </div>
      </aside>
    </div>
  );
}
