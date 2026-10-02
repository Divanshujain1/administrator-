"use client";

import { useEffect, useState } from "react";
import { getAvailableSports } from "@/lib/api/auth";
import type { VenueDraft, VenueType } from "@/components/operate/VenueContext";
import { useBodyScrollLock } from "@/components/shell/useBodyScrollLock";

const inputField =
  "w-full rounded-lg border border-border bg-dark2 px-3 py-2 text-sm text-cream outline-none accent-orange focus:border-orange";
const labelCls = "mb-1 block text-[11px] font-semibold tracking-wide text-cream-dim uppercase";

const VENUE_TYPES: VenueType[] = ["Indoor", "Outdoor", "Both"];

type FormState = {
  name: string;
  venueType: VenueType | "";
  description: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  latitude: string;
  longitude: string;
  openTime: string;
  closeTime: string;
  sports: string[];
  imageNames: string[];
};

type FieldErrors = Partial<Record<keyof FormState, string>>;

function emptyForm(): FormState {
  return {
    name: "",
    venueType: "",
    description: "",
    address: "",
    city: "",
    state: "",
    pincode: "",
    latitude: "",
    longitude: "",
    openTime: "",
    closeTime: "",
    sports: [],
    imageNames: [],
  };
}

function validate(form: FormState): FieldErrors {
  const errors: FieldErrors = {};
  if (!form.name.trim()) errors.name = "Venue name is required.";
  if (!form.venueType) errors.venueType = "Venue type is required.";
  if (!form.address.trim()) errors.address = "Address is required.";
  if (!form.city.trim()) errors.city = "City is required.";
  if (!form.openTime) errors.openTime = "Opening time is required.";
  if (!form.closeTime) errors.closeTime = "Closing time is required.";
  else if (form.openTime && form.closeTime <= form.openTime) {
    errors.closeTime = "Closing time must be after opening time.";
  }
  return errors;
}

type AddVenueDrawerProps = {
  open: boolean;
  onClose: () => void;
  onCreate: (draft: VenueDraft) => void;
};

export default function AddVenueDrawer({ open, onClose, onCreate }: AddVenueDrawerProps) {
  const [form, setForm] = useState<FormState>(emptyForm);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [sports, setSports] = useState<{ id: number; name: string }[]>([]);
  useBodyScrollLock(open);

  useEffect(() => {
    if (!open) return;
    setForm(emptyForm());
    setErrors({});
    let active = true;
    getAvailableSports().then((rows) => {
      if (active) setSports(rows);
    });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      active = false;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  }

  function toggleSport(name: string) {
    setForm((prev) => {
      const selected = prev.sports.includes(name)
        ? prev.sports.filter((sport) => sport !== name)
        : [...prev.sports, name];
      return { ...prev, sports: selected };
    });
  }

  function submit() {
    const nextErrors = validate(form);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }
    if (!form.venueType) return;
    onCreate({
      name: form.name.trim(),
      venueType: form.venueType,
      description: form.description.trim(),
      address: form.address.trim(),
      city: form.city.trim(),
      state: form.state.trim(),
      pincode: form.pincode.trim(),
      latitude: form.latitude.trim(),
      longitude: form.longitude.trim(),
      openTime: form.openTime,
      closeTime: form.closeTime,
      sports: form.sports,
      imageNames: form.imageNames,
    });
  }

  return (
    <div className="fixed inset-0 z-[80] flex justify-end">
      <button type="button" className="absolute inset-0 scrim" aria-label="Close" onClick={onClose} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-venue-title"
        className="relative z-[81] flex h-full w-full max-w-md flex-col border-l border-border bg-dark"
      >
        <div className="shrink-0 border-b border-border px-5 py-4">
          <h2
            id="add-venue-title"
            className="font-[family-name:var(--font-syne)] text-2xl font-extrabold text-cream"
          >
            Add another venue
          </h2>
          <p className="mt-1 text-sm text-cream-dim">Set up the basic details for your new venue.</p>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          <section className="space-y-3">
            <p className="text-[10px] font-bold tracking-[0.13em] text-cream-dim uppercase">
              Basic Information
            </p>
            <div>
              <label className={labelCls} htmlFor="av-name">
                Venue Name *
              </label>
              <input
                id="av-name"
                className={inputField}
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                placeholder="e.g. North Arena"
              />
              {errors.name ? <p className="mt-1 text-xs text-red-400">{errors.name}</p> : null}
            </div>
            <div>
              <label className={labelCls} htmlFor="av-type">
                Venue Type *
              </label>
              <select
                id="av-type"
                className={inputField}
                value={form.venueType}
                onChange={(e) => set("venueType", e.target.value as VenueType | "")}
              >
                <option value="">Select type</option>
                {VENUE_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
              {errors.venueType ? (
                <p className="mt-1 text-xs text-red-400">{errors.venueType}</p>
              ) : null}
            </div>
            <div>
              <label className={labelCls} htmlFor="av-description">
                Description
              </label>
              <textarea
                id="av-description"
                rows={2}
                className={`${inputField} resize-none`}
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
              />
            </div>
          </section>

          <section className="space-y-3">
            <p className="text-[10px] font-bold tracking-[0.13em] text-cream-dim uppercase">Location</p>
            <div>
              <label className={labelCls} htmlFor="av-address">
                Address *
              </label>
              <input
                id="av-address"
                className={inputField}
                value={form.address}
                onChange={(e) => set("address", e.target.value)}
              />
              {errors.address ? <p className="mt-1 text-xs text-red-400">{errors.address}</p> : null}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls} htmlFor="av-city">
                  City *
                </label>
                <input
                  id="av-city"
                  className={inputField}
                  value={form.city}
                  onChange={(e) => set("city", e.target.value)}
                />
                {errors.city ? <p className="mt-1 text-xs text-red-400">{errors.city}</p> : null}
              </div>
              <div>
                <label className={labelCls} htmlFor="av-state">
                  State
                </label>
                <input
                  id="av-state"
                  className={inputField}
                  value={form.state}
                  onChange={(e) => set("state", e.target.value)}
                />
              </div>
            </div>
            <div>
              <label className={labelCls} htmlFor="av-pincode">
                Pincode
              </label>
              <input
                id="av-pincode"
                className={inputField}
                value={form.pincode}
                onChange={(e) => set("pincode", e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls} htmlFor="av-lat">
                  Latitude
                </label>
                <input
                  id="av-lat"
                  inputMode="decimal"
                  className={inputField}
                  value={form.latitude}
                  onChange={(e) => set("latitude", e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls} htmlFor="av-lng">
                  Longitude
                </label>
                <input
                  id="av-lng"
                  inputMode="decimal"
                  className={inputField}
                  value={form.longitude}
                  onChange={(e) => set("longitude", e.target.value)}
                />
              </div>
            </div>
          </section>

          <section className="space-y-3">
            <p className="text-[10px] font-bold tracking-[0.13em] text-cream-dim uppercase">
              Operating Hours
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls} htmlFor="av-open">
                  Opening Time *
                </label>
                <input
                  id="av-open"
                  type="time"
                  className={inputField}
                  value={form.openTime}
                  onChange={(e) => set("openTime", e.target.value)}
                />
                {errors.openTime ? (
                  <p className="mt-1 text-xs text-red-400">{errors.openTime}</p>
                ) : null}
              </div>
              <div>
                <label className={labelCls} htmlFor="av-close">
                  Closing Time *
                </label>
                <input
                  id="av-close"
                  type="time"
                  className={inputField}
                  value={form.closeTime}
                  onChange={(e) => set("closeTime", e.target.value)}
                />
                {errors.closeTime ? (
                  <p className="mt-1 text-xs text-red-400">{errors.closeTime}</p>
                ) : null}
              </div>
            </div>
          </section>

          <section className="space-y-3">
            <p className="text-[10px] font-bold tracking-[0.13em] text-cream-dim uppercase">Sports</p>
            <div className="max-h-36 space-y-1.5 overflow-y-auto rounded-lg border border-border bg-dark2 p-2.5">
              {sports.map((sport) => {
                const checked = form.sports.includes(sport.name);
                return (
                  <label
                    key={sport.id}
                    className="flex cursor-pointer items-center gap-2 text-sm text-cream"
                  >
                    <input
                      type="checkbox"
                      className="accent-orange"
                      checked={checked}
                      onChange={() => toggleSport(sport.name)}
                    />
                    {sport.name}
                  </label>
                );
              })}
            </div>
          </section>

          <section className="space-y-3">
            <p className="text-[10px] font-bold tracking-[0.13em] text-cream-dim uppercase">Images</p>
            <input
              id="av-images"
              type="file"
              accept="image/*"
              multiple
              className="block w-full text-sm text-cream-dim file:mr-3 file:rounded-lg file:border file:border-border file:bg-dark2 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-cream"
              onChange={(e) => {
                const names = Array.from(e.target.files ?? []).map((file) => file.name);
                set("imageNames", names);
              }}
            />
            {form.imageNames.length > 0 ? (
              <p className="text-[11px] text-cream-dim">{form.imageNames.join(", ")}</p>
            ) : (
              <p className="text-[11px] text-cream-dim">
                Saved with the venue for now. Upload is not sent to a server yet.
              </p>
            )}
          </section>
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
            Create Venue
          </button>
        </div>
      </aside>
    </div>
  );
}
