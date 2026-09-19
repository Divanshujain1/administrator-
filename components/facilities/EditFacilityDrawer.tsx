"use client";

import { useEffect, useState } from "react";
import OperateSelect from "@/components/shell/OperateSelect";
import { useBodyScrollLock } from "@/components/shell/useBodyScrollLock";
import {
  FACILITY_TYPES,
  WEEKDAYS,
  WEEKDAY_LABELS,
  type DayHours,
  type Facility,
  type FacilityEnvironment,
  type FacilityType,
  type Weekday,
} from "./mockData";

const field =
  "w-full rounded-lg border border-border bg-dark2 px-3 py-2 text-sm outline-none focus:border-orange";
const inputField =
  "w-full rounded-lg border border-border bg-dark2 px-3 py-2 text-sm text-cream outline-none [color-scheme:dark] accent-orange focus:border-orange";
const labelCls = "mb-1 block text-[11px] font-semibold tracking-wide text-cream-dim uppercase";

type EditFacilityDrawerProps = {
  facility: Facility | null;
  onClose: () => void;
  onSave: (facility: Facility) => void;
};

type FormState = {
  name: string;
  sport: string;
  type: FacilityType;
  environment: FacilityEnvironment;
  capacity: string;
  description: string;
  basePrice: string;
  peakPrice: string;
  offPeakPrice: string;
  hours: Record<Weekday, DayHours>;
};

function fromFacility(f: Facility): FormState {
  return {
    name: f.name,
    sport: f.sport,
    type: f.type,
    environment: f.environment,
    capacity: String(f.capacity),
    description: f.description,
    basePrice: String(f.basePrice),
    peakPrice: String(f.peakPrice),
    offPeakPrice: String(f.offPeakPrice),
    hours: { ...f.operatingHours },
  };
}

function isClosed(h: DayHours): boolean {
  return h === "Closed";
}

function openValue(h: DayHours): string {
  return h === "Closed" ? "06:00" : h.open;
}

function closeValue(h: DayHours): string {
  return h === "Closed" ? "22:00" : h.close;
}

export default function EditFacilityDrawer({
  facility,
  onClose,
  onSave,
}: EditFacilityDrawerProps) {
  const [form, setForm] = useState<FormState | null>(null);
  const [error, setError] = useState<string | null>(null);
  useBodyScrollLock(Boolean(facility));

  useEffect(() => {
    if (!facility) {
      setForm(null);
      return;
    }
    setForm(fromFacility(facility));
    setError(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [facility, onClose]);

  if (!facility || !form) return null;

  const current = facility;
  const values = form;

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev));
  }

  function setDayClosed(day: Weekday, closed: boolean) {
    setForm((prev) => {
      if (!prev) return prev;
      const hours = prev.hours[day];
      return {
        ...prev,
        hours: {
          ...prev.hours,
          [day]: closed
            ? "Closed"
            : {
                open: openValue(hours),
                close: closeValue(hours),
              },
        },
      };
    });
  }

  function setDayTime(day: Weekday, part: "open" | "close", value: string) {
    setForm((prev) => {
      if (!prev) return prev;
      const hours = prev.hours[day];
      if (hours === "Closed") return prev;
      return {
        ...prev,
        hours: {
          ...prev.hours,
          [day]: { ...hours, [part]: value },
        },
      };
    });
  }

  function submit() {
    if (!values.name.trim()) {
      setError("Facility name is required.");
      return;
    }
    onSave({
      ...current,
      name: values.name.trim(),
      sport: values.sport.trim(),
      type: values.type,
      environment: values.environment,
      capacity: Number(values.capacity) || 1,
      description: values.description.trim(),
      basePrice: Number(values.basePrice) || 0,
      peakPrice: Number(values.peakPrice) || 0,
      offPeakPrice: Number(values.offPeakPrice) || 0,
      operatingHours: values.hours,
    });
  }

  return (
    <div className="fixed inset-0 z-[80] flex justify-end">
      <button type="button" className="absolute inset-0 bg-black/70" aria-label="Close" onClick={onClose} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-facility-title"
        className="relative z-[81] flex h-full w-full max-w-md flex-col border-l border-border bg-dark"
      >
        <div className="border-b border-border px-5 py-4">
          <h2
            id="edit-facility-title"
            className="font-[family-name:var(--font-syne)] text-xl font-extrabold text-cream"
          >
            Edit Facility
          </h2>
          <p className="mt-1 text-sm text-cream-dim">{facility.code}</p>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
          {error ? (
            <p className="rounded-lg border border-red-500/40 bg-red-500/15 px-3 py-2 text-sm text-red-300">
              {error}
            </p>
          ) : null}
          <div>
            <label className={labelCls} htmlFor="ef-name">
              Facility name
            </label>
            <input
              id="ef-name"
              className={inputField}
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="ef-sport">
              Sport
            </label>
            <input
              id="ef-sport"
              className={inputField}
              value={form.sport}
              onChange={(e) => set("sport", e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls} htmlFor="ef-type">
                Facility type
              </label>
              <OperateSelect
                id="ef-type"
                className={field}
                value={form.type}
                onChange={(type) => set("type", type as FacilityType)}
                options={FACILITY_TYPES.map((t) => ({ value: t, label: t }))}
              />
            </div>
            <div>
              <label className={labelCls} htmlFor="ef-env">
                Indoor / Outdoor
              </label>
              <OperateSelect
                id="ef-env"
                className={field}
                value={form.environment}
                onChange={(environment) =>
                  set("environment", environment as FacilityEnvironment)
                }
                options={[
                  { value: "Indoor", label: "Indoor" },
                  { value: "Outdoor", label: "Outdoor" },
                ]}
              />
            </div>
          </div>
          <div>
            <label className={labelCls} htmlFor="ef-cap">
              Capacity
            </label>
            <input
              id="ef-cap"
              type="number"
              min={1}
              className={inputField}
              value={form.capacity}
              onChange={(e) => set("capacity", e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Operating hours</label>
            <ul className="space-y-2">
              {WEEKDAYS.map((d) => (
                <li key={d} className="rounded-lg border border-border bg-dark2 p-2">
                  <div className="mb-1 flex items-center justify-between">
                    <span className="text-xs font-semibold text-cream">{WEEKDAY_LABELS[d]}</span>
                    <label className="flex items-center gap-1.5 text-[11px] text-cream-dim">
                      <input
                        type="checkbox"
                        checked={isClosed(form.hours[d])}
                        onChange={(e) => setDayClosed(d, e.target.checked)}
                      />
                      Closed
                    </label>
                  </div>
                  {!isClosed(form.hours[d]) ? (
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="time"
                        className={inputField}
                        value={openValue(form.hours[d])}
                        onChange={(e) => setDayTime(d, "open", e.target.value)}
                      />
                      <input
                        type="time"
                        className={inputField}
                        value={closeValue(form.hours[d])}
                        onChange={(e) => setDayTime(d, "close", e.target.value)}
                      />
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className={labelCls} htmlFor="ef-base">
                Base ₹
              </label>
              <input
                id="ef-base"
                type="number"
                className={inputField}
                value={form.basePrice}
                onChange={(e) => set("basePrice", e.target.value)}
              />
            </div>
            <div>
              <label className={labelCls} htmlFor="ef-peak">
                Peak ₹
              </label>
              <input
                id="ef-peak"
                type="number"
                className={inputField}
                value={form.peakPrice}
                onChange={(e) => set("peakPrice", e.target.value)}
              />
            </div>
            <div>
              <label className={labelCls} htmlFor="ef-off">
                Off-peak ₹
              </label>
              <input
                id="ef-off"
                type="number"
                className={inputField}
                value={form.offPeakPrice}
                onChange={(e) => set("offPeakPrice", e.target.value)}
              />
            </div>
          </div>
          <p className="mt-1 text-[11px] text-cream-dim">
            Pricing is informational — the Pricing module owns rate cards.
          </p>
          <div>
            <label className={labelCls} htmlFor="ef-desc">
              Description
            </label>
            <textarea
              id="ef-desc"
              rows={2}
              className={`${inputField} resize-none`}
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
            Save Changes
          </button>
        </div>
      </aside>
    </div>
  );
}
