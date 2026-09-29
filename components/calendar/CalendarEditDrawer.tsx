"use client";

import { useEffect, useState } from "react";
import OperateSelect from "@/components/shell/OperateSelect";
import { useBodyScrollLock } from "@/components/shell/useBodyScrollLock";
import {
  ACTIVITY_FILTER_OPTIONS,
  type ActivityType,
  type CalendarItem,
} from "./mockData";

const field =
  "w-full rounded-lg border border-border bg-dark2 px-3 py-2 text-sm outline-none focus:border-orange";
const inputField =
  "w-full rounded-lg border border-border bg-dark2 px-3 py-2 text-sm text-cream outline-none accent-orange focus:border-orange";
const labelCls = "mb-1 block text-[11px] font-semibold tracking-wide text-cream-dim uppercase";

type CalendarEditDrawerProps = {
  item: CalendarItem | null;
  onClose: () => void;
  onSave: (patch: Partial<CalendarItem>) => void;
};

export default function CalendarEditDrawer({
  item,
  onClose,
  onSave,
}: CalendarEditDrawerProps) {
  const [title, setTitle] = useState("");
  const [customer, setCustomer] = useState("");
  const [players, setPlayers] = useState("");
  const [activityType, setActivityType] = useState<ActivityType>("Standard");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  useBodyScrollLock(Boolean(item));

  useEffect(() => {
    if (!item) return;
    setTitle(item.title);
    setCustomer(item.customer ?? "");
    setPlayers(item.players != null ? String(item.players) : "");
    setActivityType(item.activityType);
    setNote(item.note ?? "");
    setError(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [item, onClose]);

  if (!item) return null;

  function submit() {
    if (!title.trim()) {
      setError("Title is required.");
      return;
    }
    const parsedPlayers = players.trim() ? Number(players) : undefined;
    if (players.trim() && (!Number.isFinite(parsedPlayers) || (parsedPlayers ?? 0) < 1)) {
      setError("Players must be a positive number.");
      return;
    }
    onSave({
      title: title.trim(),
      customer: customer.trim() || undefined,
      players: parsedPlayers,
      activityType,
      note: note.trim() || undefined,
    });
  }

  return (
    <div className="fixed inset-0 z-[90] flex justify-end">
      <button type="button" className="absolute inset-0 scrim" aria-label="Close" onClick={onClose} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="cal-edit-title"
        className="relative z-[91] flex h-full w-full max-w-md flex-col border-l border-border bg-dark"
      >
        <div className="border-b border-border px-5 py-4">
          <h2
            id="cal-edit-title"
            className="font-[family-name:var(--font-syne)] text-xl font-extrabold text-cream"
          >
            Edit booking
          </h2>
          <p className="mt-1 text-sm text-cream-dim">{item.id}</p>
        </div>
        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
          {error ? (
            <p className="rounded-lg border border-red-500/40 bg-red-500/15 px-3 py-2 text-sm text-red-300">
              {error}
            </p>
          ) : null}
          <div>
            <label className={labelCls} htmlFor="cal-edit-title-field">
              Title
            </label>
            <input
              id="cal-edit-title-field"
              className={inputField}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="cal-edit-customer">
              Customer
            </label>
            <input
              id="cal-edit-customer"
              className={inputField}
              value={customer}
              onChange={(e) => setCustomer(e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="cal-edit-players">
              Players
            </label>
            <input
              id="cal-edit-players"
              type="number"
              min={1}
              className={inputField}
              value={players}
              onChange={(e) => setPlayers(e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="cal-edit-activity">
              Activity
            </label>
            <OperateSelect
              id="cal-edit-activity"
              className={field}
              value={activityType}
              onChange={(v) => setActivityType(v as ActivityType)}
              options={ACTIVITY_FILTER_OPTIONS.map((a) => ({ value: a, label: a }))}
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="cal-edit-note">
              Note
            </label>
            <textarea
              id="cal-edit-note"
              rows={3}
              className={`${field} resize-none`}
              value={note}
              onChange={(e) => setNote(e.target.value)}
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
            Save
          </button>
        </div>
      </aside>
    </div>
  );
}
