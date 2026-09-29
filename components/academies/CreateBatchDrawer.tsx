"use client";

import { useEffect, useState } from "react";
import OperateSelect from "@/components/shell/OperateSelect";
import { useBodyScrollLock } from "@/components/shell/useBodyScrollLock";
import {
  BATCH_COACHES,
  BATCH_DAYS,
  BATCH_SPORTS,
  formatTiming,
  type AcademyBatch,
} from "./mockData";

const field =
  "w-full rounded-lg border border-border bg-dark2 px-3 py-2 text-sm outline-none focus:border-orange";
const inputField =
  "w-full rounded-lg border border-border bg-dark2 px-3 py-2 text-sm text-cream outline-none accent-orange focus:border-orange";
const labelCls = "mb-1 block text-[11px] font-semibold tracking-wide text-cream-dim uppercase";

type CreateBatchDrawerProps = {
  open: boolean;
  onClose: () => void;
  onCreate: (draft: Omit<AcademyBatch, "id">) => void;
};

export default function CreateBatchDrawer({ open, onClose, onCreate }: CreateBatchDrawerProps) {
  const [group, setGroup] = useState("");
  const [sport, setSport] = useState<string>(BATCH_SPORTS[0]);
  const [coach, setCoach] = useState<string>(BATCH_COACHES[0]);
  const [days, setDays] = useState<string[]>(["Mon", "Wed", "Fri"]);
  const [startTime, setStartTime] = useState("17:00");
  const [endTime, setEndTime] = useState("18:00");
  const [capacity, setCapacity] = useState("20");
  const [fee, setFee] = useState("2500");
  const [error, setError] = useState<string | null>(null);
  useBodyScrollLock(open);

  useEffect(() => {
    if (!open) return;
    setGroup("");
    setSport(BATCH_SPORTS[0]);
    setCoach(BATCH_COACHES[0]);
    setDays(["Mon", "Wed", "Fri"]);
    setStartTime("17:00");
    setEndTime("18:00");
    setCapacity("20");
    setFee("2500");
    setError(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  function toggleDay(day: string) {
    setDays((prev) => (prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]));
  }

  function submit() {
    if (!group.trim()) {
      setError("Batch name is required.");
      return;
    }
    if (days.length === 0) {
      setError("Select at least one day.");
      return;
    }
    if (!startTime || !endTime) {
      setError("Start and end time are required.");
      return;
    }
    const max = Number(capacity);
    if (!Number.isFinite(max) || max < 1) {
      setError("Capacity must be at least 1.");
      return;
    }
    const dayLabel = days.join("/");
    onCreate({
      sport,
      group: group.trim(),
      days: dayLabel,
      startTime,
      endTime,
      timing: formatTiming(dayLabel, startTime, endTime),
      coach,
      students: 0,
      max,
      fee: Number(fee) || 0,
      roster: [],
    });
  }

  return (
    <div className="fixed inset-0 z-[80] flex justify-end">
      <button type="button" className="absolute inset-0 scrim" aria-label="Close" onClick={onClose} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-batch-title"
        className="relative z-[81] flex h-full w-full max-w-md flex-col border-l border-border bg-dark"
      >
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div>
            <h2
              id="create-batch-title"
              className="font-[family-name:var(--font-syne)] text-2xl font-extrabold text-cream"
            >
              Create Batch
            </h2>
            <p className="mt-1 text-sm text-cream-dim">Add a coaching batch for this venue.</p>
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

        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
          {error ? (
            <p className="rounded-lg border border-red-500/40 bg-red-500/15 px-3 py-2 text-sm text-red-300">
              {error}
            </p>
          ) : null}
          <div>
            <label className={labelCls} htmlFor="cb-name">
              Batch name
            </label>
            <input
              id="cb-name"
              className={inputField}
              value={group}
              onChange={(e) => setGroup(e.target.value)}
              placeholder="e.g. U-12 Mixed"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls} htmlFor="cb-sport">
                Sport
              </label>
              <OperateSelect
                id="cb-sport"
                className={field}
                value={sport}
                onChange={setSport}
                options={BATCH_SPORTS.map((s) => ({ value: s, label: s }))}
              />
            </div>
            <div>
              <label className={labelCls} htmlFor="cb-coach">
                Coach
              </label>
              <OperateSelect
                id="cb-coach"
                className={field}
                value={coach}
                onChange={setCoach}
                options={BATCH_COACHES.map((c) => ({ value: c, label: c }))}
              />
            </div>
          </div>
          <div>
            <p className={labelCls}>Days</p>
            <div className="flex flex-wrap gap-2">
              {BATCH_DAYS.map((day) => {
                const selected = days.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleDay(day)}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-bold ${
                      selected
                        ? "border-orange bg-orange text-ink"
                        : "border-border bg-dark2 text-cream-dim hover:text-cream"
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls} htmlFor="cb-start">
                Start time
              </label>
              <input
                id="cb-start"
                type="time"
                className={inputField}
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
              />
            </div>
            <div>
              <label className={labelCls} htmlFor="cb-end">
                End time
              </label>
              <input
                id="cb-end"
                type="time"
                className={inputField}
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls} htmlFor="cb-cap">
                Capacity
              </label>
              <input
                id="cb-cap"
                type="number"
                min={1}
                className={inputField}
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
              />
            </div>
            <div>
              <label className={labelCls} htmlFor="cb-fee">
                Fee / month (₹)
              </label>
              <input
                id="cb-fee"
                type="number"
                min={0}
                className={inputField}
                value={fee}
                onChange={(e) => setFee(e.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="flex shrink-0 gap-2 border-t border-border px-5 py-4">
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
            Create Batch
          </button>
        </div>
      </aside>
    </div>
  );
}
