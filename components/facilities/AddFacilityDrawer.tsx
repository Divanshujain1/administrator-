"use client";

import { useEffect, useState } from "react";
import type { VenueId } from "@/components/operate/VenueContext";
import {
  FACILITY_TYPES,
  defaultWeekHours,
  type Facility,
  type FacilityEnvironment,
  type FacilityStatus,
  type FacilityType,
} from "./mockData";

const field =
  "w-full rounded-lg border border-border bg-dark2 px-3 py-2 text-sm text-cream outline-none [color-scheme:dark] focus:border-orange";
const labelCls = "mb-1 block text-[11px] font-semibold tracking-wide text-cream-dim uppercase";

type AddFacilityDrawerProps = {
  open: boolean;
  venueId: VenueId;
  onClose: () => void;
  onCreate: (
    draft: Omit<Facility, "id" | "code">,
  ) => void;
};

type FormState = {
  name: string;
  sport: string;
  type: FacilityType;
  environment: FacilityEnvironment;
  capacity: string;
  description: string;
  openTime: string;
  closeTime: string;
  basePrice: string;
  status: FacilityStatus;
};

function emptyForm(): FormState {
  return {
    name: "",
    sport: "Badminton",
    type: "Court",
    environment: "Indoor",
    capacity: "4",
    description: "",
    openTime: "06:00",
    closeTime: "22:00",
    basePrice: "800",
    status: "Open",
  };
}

export default function AddFacilityDrawer({
  open,
  venueId,
  onClose,
  onCreate,
}: AddFacilityDrawerProps) {
  const [form, setForm] = useState<FormState>(emptyForm);
  const [error, setError] = useState<string | null>(null);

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
      setError("Facility name is required.");
      return;
    }
    if (!form.sport.trim()) {
      setError("Sport is required.");
      return;
    }
    const base = Number(form.basePrice) || 0;
    const capacity = Number(form.capacity) || 1;
    onCreate({
      venueId,
      name: form.name.trim(),
      sport: form.sport.trim(),
      type: form.type,
      environment: form.environment,
      status: form.status,
      capacity,
      description: form.description.trim() || "No description provided.",
      operatingHours: defaultWeekHours(form.openTime, form.closeTime),
      basePrice: base,
      peakPrice: Math.round(base * 1.25),
      offPeakPrice: Math.round(base * 0.8),
      todayClosure: form.status !== "Open",
    });
  }

  return (
    <div className="fixed inset-0 z-[80] flex justify-end">
      <button type="button" className="absolute inset-0 bg-black/70" aria-label="Close" onClick={onClose} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-facility-title"
        className="relative z-[81] flex h-full w-full max-w-md flex-col border-l border-border bg-dark"
      >
        <div className="border-b border-border px-5 py-4">
          <h2
            id="add-facility-title"
            className="font-[family-name:var(--font-syne)] text-xl font-extrabold text-cream"
          >
            Add Facility
          </h2>
          <p className="mt-1 text-sm text-cream-dim">Add inventory for the selected venue.</p>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
          {error ? (
            <p className="rounded-lg border border-red-500/40 bg-red-500/15 px-3 py-2 text-sm text-red-300">
              {error}
            </p>
          ) : null}
          <div>
            <label className={labelCls} htmlFor="af-name">
              Facility name
            </label>
            <input
              id="af-name"
              className={field}
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              placeholder="e.g. Badminton Court 3"
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="af-sport">
              Sport
            </label>
            <input
              id="af-sport"
              className={field}
              value={form.sport}
              onChange={(e) => set("sport", e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls} htmlFor="af-type">
                Facility type
              </label>
              <select
                id="af-type"
                className={field}
                value={form.type}
                onChange={(e) => set("type", e.target.value as FacilityType)}
              >
                {FACILITY_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls} htmlFor="af-env">
                Indoor / Outdoor
              </label>
              <select
                id="af-env"
                className={field}
                value={form.environment}
                onChange={(e) => set("environment", e.target.value as FacilityEnvironment)}
              >
                <option value="Indoor">Indoor</option>
                <option value="Outdoor">Outdoor</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls} htmlFor="af-cap">
                Capacity
              </label>
              <input
                id="af-cap"
                type="number"
                min={1}
                className={field}
                value={form.capacity}
                onChange={(e) => set("capacity", e.target.value)}
              />
            </div>
            <div>
              <label className={labelCls} htmlFor="af-status">
                Initial status
              </label>
              <select
                id="af-status"
                className={field}
                value={form.status}
                onChange={(e) => set("status", e.target.value as FacilityStatus)}
              >
                <option value="Open">Open</option>
                <option value="Closed">Closed</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls} htmlFor="af-open">
                Opens
              </label>
              <input
                id="af-open"
                type="time"
                className={field}
                value={form.openTime}
                onChange={(e) => set("openTime", e.target.value)}
              />
            </div>
            <div>
              <label className={labelCls} htmlFor="af-close">
                Closes
              </label>
              <input
                id="af-close"
                type="time"
                className={field}
                value={form.closeTime}
                onChange={(e) => set("closeTime", e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className={labelCls} htmlFor="af-price">
              Base price / hour (₹)
            </label>
            <input
              id="af-price"
              type="number"
              min={0}
              className={field}
              value={form.basePrice}
              onChange={(e) => set("basePrice", e.target.value)}
            />
            <p className="mt-1 text-[11px] text-cream-dim">
              Informational only — full pricing lives in the Pricing module.
            </p>
          </div>
          <div>
            <label className={labelCls} htmlFor="af-desc">
              Description
            </label>
            <textarea
              id="af-desc"
              rows={2}
              className={`${field} resize-none`}
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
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
            className="flex-1 rounded-lg bg-orange px-3.5 py-2.5 text-sm font-bold text-black hover:bg-[#ff5500]"
          >
            Add Facility
          </button>
        </div>
      </aside>
    </div>
  );
}
