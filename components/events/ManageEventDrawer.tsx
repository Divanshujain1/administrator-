"use client";

import { useEffect, useState } from "react";
import OperateSelect from "@/components/shell/OperateSelect";
import { useBodyScrollLock } from "@/components/shell/useBodyScrollLock";
import { EVENT_STATUSES, type EventStatus, type VenueEvent } from "./mockData";

const field =
  "w-full rounded-lg border border-border bg-dark2 px-3 py-2 text-sm outline-none focus:border-orange";
const inputField =
  "w-full rounded-lg border border-border bg-dark2 px-3 py-2 text-sm text-cream outline-none accent-orange focus:border-orange";
const labelCls = "mb-1 block text-[11px] font-semibold tracking-wide text-cream-dim uppercase";

type ManageEventDrawerProps = {
  event: VenueEvent | null;
  onClose: () => void;
  onSave: (id: string, patch: Pick<VenueEvent, "status" | "registered" | "teams" | "revenue">) => void;
  onArchive?: (id: string) => void;
};

export default function ManageEventDrawer({ event, onClose, onSave, onArchive }: ManageEventDrawerProps) {
  const [status, setStatus] = useState<EventStatus>("Upcoming");
  const [registered, setRegistered] = useState("0");
  const [teams, setTeams] = useState("");
  const [revenue, setRevenue] = useState("0");
  const [error, setError] = useState<string | null>(null);
  useBodyScrollLock(Boolean(event));

  useEffect(() => {
    if (!event) return;
    setStatus(event.status);
    setRegistered(String(event.registered));
    setTeams(event.teams);
    setRevenue(String(event.revenue));
    setError(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [event, onClose]);

  if (!event) return null;
  const current = event;

  function submit() {
    const nextRegistered = Number(registered);
    if (!Number.isFinite(nextRegistered) || nextRegistered < 0) {
      setError("Registered must be 0 or more.");
      return;
    }
    if (nextRegistered > current.capacity) {
      setError(`Registered cannot exceed capacity (${current.capacity}).`);
      return;
    }
    onSave(current.id, {
      status,
      registered: nextRegistered,
      teams: teams.trim() || current.teams,
      revenue: Number(revenue) || 0,
    });
  }

  return (
    <div className="fixed inset-0 z-[80] flex justify-end">
      <button type="button" className="absolute inset-0 scrim" aria-label="Close" onClick={onClose} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="manage-event-title"
        className="relative z-[81] flex h-full w-full max-w-md flex-col border-l border-border bg-dark"
      >
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div>
            <h2
              id="manage-event-title"
              className="font-[family-name:var(--font-syne)] text-2xl font-extrabold text-cream"
            >
              Manage Event
            </h2>
            <p className="mt-1 text-sm text-cream-dim">
              {event.name} · {event.id}
            </p>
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
          <div className="rounded-lg border border-border bg-dark2 px-3 py-3 text-sm text-cream-dim">
            <p>{event.sport} · {event.type}</p>
            <p className="mt-1">
              {event.date} · {event.time} · {event.venue}
            </p>
            <p className="mt-1">Capacity {event.capacity}</p>
          </div>
          <div>
            <label className={labelCls} htmlFor="me-status">
              Status
            </label>
            <OperateSelect
              id="me-status"
              className={field}
              value={status}
              onChange={(value) => setStatus(value as EventStatus)}
              options={EVENT_STATUSES.map((s) => ({ value: s, label: s }))}
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="me-registered">
              Registered
            </label>
            <input
              id="me-registered"
              type="number"
              min={0}
              max={event.capacity}
              className={inputField}
              value={registered}
              onChange={(e) => setRegistered(e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="me-teams">
              Teams / participants
            </label>
            <input
              id="me-teams"
              className={inputField}
              value={teams}
              onChange={(e) => setTeams(e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="me-revenue">
              Revenue (₹)
            </label>
            <input
              id="me-revenue"
              type="number"
              min={0}
              className={inputField}
              value={revenue}
              onChange={(e) => setRevenue(e.target.value)}
            />
          </div>
        </div>

        <div className="flex shrink-0 gap-2 border-t border-border px-5 py-4">
          {onArchive && (
            <button
              type="button"
              onClick={() => {
                if (window.confirm("Are you sure you want to archive this event?")) {
                  onArchive(current.id);
                }
              }}
              className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2.5 text-xs font-semibold text-red-400 hover:bg-red-500/20"
            >
              Archive
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-lg border border-border px-3.5 py-2.5 text-sm font-medium text-cream-dim hover:text-cream"
          >
            Close
          </button>
          <button
            type="button"
            onClick={submit}
            className="flex-1 rounded-lg bg-orange px-3.5 py-2.5 text-sm font-bold text-ink hover-accent-lift"
          >
            Save Changes
          </button>
        </div>
      </aside>
    </div>
  );
}
