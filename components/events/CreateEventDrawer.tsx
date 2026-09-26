"use client";

import { useEffect, useState } from "react";
import OperateSelect from "@/components/shell/OperateSelect";
import { useBodyScrollLock } from "@/components/shell/useBodyScrollLock";
import {
  EVENT_SPORTS,
  EVENT_STATUSES,
  EVENT_TYPES,
  type EventStatus,
  type VenueEvent,
} from "./mockData";

const field =
  "w-full rounded-lg border border-border bg-dark2 px-3 py-2 text-sm outline-none focus:border-orange";
const inputField =
  "w-full rounded-lg border border-border bg-dark2 px-3 py-2 text-sm text-cream outline-none accent-orange focus:border-orange";
const labelCls = "mb-1 block text-[11px] font-semibold tracking-wide text-cream-dim uppercase";

type CreateEventDrawerProps = {
  open: boolean;
  onClose: () => void;
  onCreate: (draft: Omit<VenueEvent, "id">) => void;
};

type FormState = {
  name: string;
  sport: string;
  type: string;
  venue: string;
  date: string;
  time: string;
  teams: string;
  capacity: string;
  registered: string;
  revenue: string;
  status: EventStatus;
};

function emptyForm(): FormState {
  return {
    name: "",
    sport: "Football",
    type: "Open Match Tournament",
    venue: "",
    date: new Date().toISOString().slice(0, 10),
    time: "18:00",
    teams: "",
    capacity: "20",
    registered: "0",
    revenue: "0",
    status: "Upcoming",
  };
}

export default function CreateEventDrawer({ open, onClose, onCreate }: CreateEventDrawerProps) {
  const [form, setForm] = useState<FormState>(emptyForm);
  const [error, setError] = useState<string | null>(null);
  useBodyScrollLock(open);

  useEffect(() => {
    if (!open) return;
    setForm(emptyForm());
    setError(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function submit() {
    if (!form.name.trim()) {
      setError("Event name is required.");
      return;
    }
    if (!form.venue.trim()) {
      setError("Venue / facility is required.");
      return;
    }
    if (!form.date || !form.time) {
      setError("Date and time are required.");
      return;
    }
    const capacity = Number(form.capacity);
    if (!Number.isFinite(capacity) || capacity < 1) {
      setError("Capacity must be at least 1.");
      return;
    }
    const registered = Math.max(0, Number(form.registered) || 0);
    onCreate({
      name: form.name.trim(),
      sport: form.sport,
      type: form.type,
      venue: form.venue.trim(),
      date: form.date,
      time: form.time,
      teams: form.teams.trim() || `${registered} registered`,
      capacity,
      registered: Math.min(registered, capacity),
      revenue: Number(form.revenue) || 0,
      status: form.status,
    });
  }

  return (
    <div className="fixed inset-0 z-[80] flex justify-end">
      <button type="button" className="absolute inset-0 scrim" aria-label="Close" onClick={onClose} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-event-title"
        className="relative z-[81] flex h-full w-full max-w-md flex-col border-l border-border bg-dark"
      >
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div>
            <h2
              id="create-event-title"
              className="font-[family-name:var(--font-syne)] text-2xl font-extrabold text-cream"
            >
              Create Event
            </h2>
            <p className="mt-1 text-sm text-cream-dim">Add a tournament or venue event.</p>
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
            <label className={labelCls} htmlFor="ce-name">
              Event name
            </label>
            <input
              id="ce-name"
              className={inputField}
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              placeholder="e.g. Sunday Box Cricket Cup"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls} htmlFor="ce-sport">
                Sport
              </label>
              <OperateSelect
                id="ce-sport"
                className={field}
                value={form.sport}
                onChange={(sport) => set("sport", sport)}
                options={EVENT_SPORTS.map((s) => ({ value: s, label: s }))}
              />
            </div>
            <div>
              <label className={labelCls} htmlFor="ce-type">
                Type
              </label>
              <OperateSelect
                id="ce-type"
                className={field}
                value={form.type}
                onChange={(type) => set("type", type)}
                options={EVENT_TYPES.map((t) => ({ value: t, label: t }))}
              />
            </div>
          </div>
          <div>
            <label className={labelCls} htmlFor="ce-venue">
              Facility
            </label>
            <input
              id="ce-venue"
              className={inputField}
              value={form.venue}
              onChange={(e) => set("venue", e.target.value)}
              placeholder="e.g. Turf A"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls} htmlFor="ce-date">
                Date
              </label>
              <input
                id="ce-date"
                type="date"
                className={inputField}
                value={form.date}
                onChange={(e) => set("date", e.target.value)}
              />
            </div>
            <div>
              <label className={labelCls} htmlFor="ce-time">
                Time
              </label>
              <input
                id="ce-time"
                type="time"
                className={inputField}
                value={form.time}
                onChange={(e) => set("time", e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className={labelCls} htmlFor="ce-teams">
              Teams / participants
            </label>
            <input
              id="ce-teams"
              className={inputField}
              value={form.teams}
              onChange={(e) => set("teams", e.target.value)}
              placeholder="e.g. 8 teams · 80 players"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls} htmlFor="ce-capacity">
                Capacity
              </label>
              <input
                id="ce-capacity"
                type="number"
                min={1}
                className={inputField}
                value={form.capacity}
                onChange={(e) => set("capacity", e.target.value)}
              />
            </div>
            <div>
              <label className={labelCls} htmlFor="ce-registered">
                Registered
              </label>
              <input
                id="ce-registered"
                type="number"
                min={0}
                className={inputField}
                value={form.registered}
                onChange={(e) => set("registered", e.target.value)}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls} htmlFor="ce-revenue">
                Revenue (₹)
              </label>
              <input
                id="ce-revenue"
                type="number"
                min={0}
                className={inputField}
                value={form.revenue}
                onChange={(e) => set("revenue", e.target.value)}
              />
            </div>
            <div>
              <label className={labelCls} htmlFor="ce-status">
                Status
              </label>
              <OperateSelect
                id="ce-status"
                className={field}
                value={form.status}
                onChange={(status) => set("status", status as EventStatus)}
                options={EVENT_STATUSES.map((s) => ({ value: s, label: s }))}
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
            Create Event
          </button>
        </div>
      </aside>
    </div>
  );
}
