"use client";

import { useEffect, useState } from "react";
import { useBodyScrollLock } from "@/components/shell/useBodyScrollLock";
import { durationMinutes, type Booking } from "./mockData";

const inputField =
  "w-full rounded-lg border border-border bg-dark2 px-3 py-2 text-sm text-cream outline-none accent-orange focus:border-orange";
const labelCls = "mb-1 block text-[11px] font-semibold tracking-wide text-cream-dim uppercase";

type BookingRescheduleDrawerProps = {
  booking: Booking | null;
  onClose: () => void;
  onSave: (next: { date: string; startTime: string; endTime: string }) => void;
};

export default function BookingRescheduleDrawer({
  booking,
  onClose,
  onSave,
}: BookingRescheduleDrawerProps) {
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [error, setError] = useState<string | null>(null);
  useBodyScrollLock(Boolean(booking));

  useEffect(() => {
    if (!booking) return;
    setDate(booking.date);
    setStartTime(booking.startTime);
    setEndTime(booking.endTime);
    setError(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [booking, onClose]);

  if (!booking) return null;

  function submit() {
    if (!date || !startTime || !endTime) {
      setError("Date and time are required.");
      return;
    }
    if (durationMinutes(startTime, endTime) <= 0) {
      setError("End time must be after start time.");
      return;
    }
    onSave({ date, startTime, endTime });
  }

  return (
    <div className="fixed inset-0 z-[90] flex justify-end">
      <button type="button" className="absolute inset-0 scrim" aria-label="Close" onClick={onClose} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="bk-reschedule-title"
        className="relative z-[91] flex h-full w-full max-w-md flex-col border-l border-border bg-dark"
      >
        <div className="border-b border-border px-5 py-4">
          <h2
            id="bk-reschedule-title"
            className="font-[family-name:var(--font-syne)] text-xl font-extrabold text-cream"
          >
            Reschedule booking
          </h2>
          <p className="mt-1 text-sm text-cream-dim">{booking.id}</p>
        </div>
        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
          {error ? (
            <p className="rounded-lg border border-red-500/40 bg-red-500/15 px-3 py-2 text-sm text-red-300">
              {error}
            </p>
          ) : null}
          <div>
            <label className={labelCls} htmlFor="bk-rs-date">
              Date
            </label>
            <input
              id="bk-rs-date"
              type="date"
              className={inputField}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls} htmlFor="bk-rs-start">
                Start
              </label>
              <input
                id="bk-rs-start"
                type="time"
                className={inputField}
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
              />
            </div>
            <div>
              <label className={labelCls} htmlFor="bk-rs-end">
                End
              </label>
              <input
                id="bk-rs-end"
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
            Save
          </button>
        </div>
      </aside>
    </div>
  );
}
