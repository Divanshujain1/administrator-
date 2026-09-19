"use client";

import { useEffect, useState } from "react";
import type { VenueId } from "@/components/operate/VenueContext";
import OperateSelect from "@/components/shell/OperateSelect";
import { useBodyScrollLock } from "@/components/shell/useBodyScrollLock";
import {
  MATCH_LEVELS,
  durationMinutes,
  findFacilityConflict,
  formatDateKey,
  getMatchFacilities,
  isFacilityUnavailable,
  type MatchFacility,
  type MatchLevel,
  type OpenMatch,
} from "./mockData";

const field =
  "w-full rounded-lg border border-border bg-dark2 px-3 py-2 text-sm outline-none focus:border-orange";
const inputField =
  "w-full rounded-lg border border-border bg-dark2 px-3 py-2 text-sm text-cream outline-none [color-scheme:dark] accent-orange focus:border-orange";
const labelCls = "mb-1 block text-[11px] font-semibold tracking-wide text-cream-dim uppercase";

type CreateOpenMatchDrawerProps = {
  open: boolean;
  venueId: VenueId;
  matches: OpenMatch[];
  onClose: () => void;
  onCreate: (draft: Omit<OpenMatch, "id" | "createdAt">) => void;
};

type FormState = {
  title: string;
  facilityId: string;
  date: string;
  startTime: string;
  endTime: string;
  level: MatchLevel;
  capacity: string;
  price: string;
  notes: string;
};

function emptyForm(): FormState {
  return {
    title: "",
    facilityId: "",
    date: formatDateKey(new Date()),
    startTime: "18:00",
    endTime: "19:30",
    level: "Mixed",
    capacity: "8",
    price: "180",
    notes: "",
  };
}

export default function CreateOpenMatchDrawer({
  open,
  venueId,
  matches,
  onClose,
  onCreate,
}: CreateOpenMatchDrawerProps) {
  const [form, setForm] = useState<FormState>(emptyForm);
  const [error, setError] = useState<string | null>(null);
  const facilities = getMatchFacilities(venueId);
  useBodyScrollLock(open);

  useEffect(() => {
    if (!open) return;
    const next = emptyForm();
    const firstOpen = facilities.find((f) => !isFacilityUnavailable(f));
    next.facilityId = firstOpen?.id ?? facilities[0]?.id ?? "";
    setForm(next);
    setError(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reset only when drawer opens
  }, [open, venueId, onClose]);

  if (!open) return null;

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function facilityLabel(f: MatchFacility): string {
    if (isFacilityUnavailable(f)) return `${f.name} (${f.status})`;
    return f.name;
  }

  function submit() {
    if (!form.title.trim()) {
      setError("Match title is required.");
      return;
    }
    const fac = facilities.find((f) => f.id === form.facilityId);
    if (!fac) {
      setError("Facility is required.");
      return;
    }
    if (!form.date) {
      setError("Date is required.");
      return;
    }
    if (!form.startTime || !form.endTime) {
      setError("Start and end time are required.");
      return;
    }
    if (form.startTime >= form.endTime) {
      setError("Start time must be before end time.");
      return;
    }
    const capacity = Number(form.capacity);
    if (!Number.isFinite(capacity) || capacity <= 1) {
      setError("Player capacity must be greater than 1.");
      return;
    }
    const price = Number(form.price);
    if (!Number.isFinite(price) || price < 0) {
      setError("Price per player must be 0 or greater.");
      return;
    }

    if (isFacilityUnavailable(fac)) {
      setError(`${fac.name} is currently unavailable.`);
      return;
    }

    const conflict = findFacilityConflict(
      matches,
      fac.id,
      form.date,
      form.startTime,
      form.endTime,
    );
    if (conflict) {
      setError(
        "Facility conflict — this facility already has an active session during this time.",
      );
      return;
    }

    onCreate({
      venueId,
      title: form.title.trim(),
      sport: fac.sport,
      facilityId: fac.id,
      facilityName: fac.name,
      date: form.date,
      startTime: form.startTime,
      endTime: form.endTime,
      durationMinutes: durationMinutes(form.startTime, form.endTime),
      level: form.level,
      capacity,
      pricePerPlayer: price,
      status: "Open",
      host: "Venue",
      source: "VenueOS",
      description: form.notes.trim() || "Open match session.",
      notes: form.notes.trim(),
      players: [],
    });
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
      <button
        type="button"
        className="absolute inset-0 bg-black/60 backdrop-blur-md"
        aria-label="Close"
        onClick={onClose}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-om-title"
        className="relative z-[81] flex max-h-[min(90vh,840px)] w-full max-w-lg flex-col overflow-hidden rounded-lg border border-border bg-dark shadow-xl"
      >
        <div className="shrink-0 border-b border-border px-5 py-4">
          <h2
            id="create-om-title"
            className="font-[family-name:var(--font-syne)] text-xl font-extrabold text-cream"
          >
            Create Open Match
          </h2>
          <p className="mt-1 text-sm text-cream-dim">Open a session players can join.</p>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
          {error ? (
            <p className="rounded-lg border border-red-500/40 bg-red-500/15 px-3 py-2 text-sm text-red-300">
              {error}
            </p>
          ) : null}
          <div>
            <label className={labelCls} htmlFor="om-title">
              Match title
            </label>
            <input
              id="om-title"
              className={inputField}
              value={form.title}
              onChange={(e) => set("title", e.target.value)}
              placeholder="e.g. Saturday Evening Badminton"
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="om-facility">
              Facility
            </label>
            <OperateSelect
              id="om-facility"
              className={field}
              value={form.facilityId}
              onChange={(facilityId) => set("facilityId", facilityId)}
              options={facilities.map((f) => ({
                value: f.id,
                label: facilityLabel(f),
              }))}
            />
            <p className="mt-1 text-[11px] text-cream-dim">
              Sport is taken from the selected facility. Unavailable facilities are rejected on create.
            </p>
          </div>
          <div>
            <label className={labelCls} htmlFor="om-date">
              Date
            </label>
            <input
              id="om-date"
              type="date"
              className={inputField}
              value={form.date}
              onChange={(e) => set("date", e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls} htmlFor="om-start">
                Start time
              </label>
              <input
                id="om-start"
                type="time"
                className={inputField}
                value={form.startTime}
                onChange={(e) => set("startTime", e.target.value)}
              />
            </div>
            <div>
              <label className={labelCls} htmlFor="om-end">
                End time
              </label>
              <input
                id="om-end"
                type="time"
                className={inputField}
                value={form.endTime}
                onChange={(e) => set("endTime", e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className={labelCls} htmlFor="om-level">
              Level
            </label>
            <OperateSelect
              id="om-level"
              className={field}
              value={form.level}
              onChange={(level) => set("level", level as MatchLevel)}
              options={MATCH_LEVELS.map((l) => ({ value: l, label: l }))}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls} htmlFor="om-cap">
                Player capacity
              </label>
              <input
                id="om-cap"
                type="number"
                min={2}
                className={inputField}
                value={form.capacity}
                onChange={(e) => set("capacity", e.target.value)}
              />
            </div>
            <div>
              <label className={labelCls} htmlFor="om-price">
                Price / player (₹)
              </label>
              <input
                id="om-price"
                type="number"
                min={0}
                className={inputField}
                value={form.price}
                onChange={(e) => set("price", e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className={labelCls} htmlFor="om-notes">
              Description / notes
            </label>
            <textarea
              id="om-notes"
              rows={3}
              className={`${inputField} resize-none`}
              value={form.notes}
              onChange={(e) => set("notes", e.target.value)}
            />
          </div>
          <p className="text-[11px] text-cream-dim">Initial status: Open</p>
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
            className="flex-1 rounded-lg bg-orange px-3.5 py-2.5 text-sm font-bold text-black hover:bg-[#ff5500]"
          >
            Create Open Match
          </button>
        </div>
      </aside>
    </div>
  );
}
