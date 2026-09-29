"use client";

import { useEffect, useState } from "react";
import { useBodyScrollLock } from "@/components/shell/useBodyScrollLock";
import type { Facility } from "./mockData";

const inputField =
  "w-full rounded-lg border border-border bg-dark2 px-3 py-2 text-sm text-cream outline-none accent-orange focus:border-orange";
const labelCls = "mb-1 block text-[11px] font-semibold tracking-wide text-cream-dim uppercase";

type DuplicateFacilityDrawerProps = {
  facility: Facility | null;
  onClose: () => void;
  onDuplicate: (name: string) => void;
};

export default function DuplicateFacilityDrawer({
  facility,
  onClose,
  onDuplicate,
}: DuplicateFacilityDrawerProps) {
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  useBodyScrollLock(Boolean(facility));

  useEffect(() => {
    if (!facility) return;
    setName(`${facility.name} (copy)`);
    setError(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [facility, onClose]);

  if (!facility) return null;

  function submit() {
    if (!name.trim()) {
      setError("Name is required.");
      return;
    }
    onDuplicate(name.trim());
  }

  return (
    <div className="fixed inset-0 z-[90] flex justify-end">
      <button type="button" className="absolute inset-0 scrim" aria-label="Close" onClick={onClose} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="fac-dup-title"
        className="relative z-[91] flex h-full w-full max-w-md flex-col border-l border-border bg-dark"
      >
        <div className="border-b border-border px-5 py-4">
          <h2
            id="fac-dup-title"
            className="font-[family-name:var(--font-syne)] text-xl font-extrabold text-cream"
          >
            Duplicate facility
          </h2>
          <p className="mt-1 text-sm text-cream-dim">
            Copies {facility.code}. The original is unchanged.
          </p>
        </div>
        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
          {error ? (
            <p className="rounded-lg border border-red-500/40 bg-red-500/15 px-3 py-2 text-sm text-red-300">
              {error}
            </p>
          ) : null}
          <div>
            <label className={labelCls} htmlFor="fac-dup-name">
              New name
            </label>
            <input
              id="fac-dup-name"
              className={inputField}
              value={name}
              onChange={(e) => setName(e.target.value)}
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
            Duplicate
          </button>
        </div>
      </aside>
    </div>
  );
}
