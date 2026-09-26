"use client";

import { useEffect, useState } from "react";
import OperateSelect from "@/components/shell/OperateSelect";
import { useBodyScrollLock } from "@/components/shell/useBodyScrollLock";
import {
  CUSTOMER_SKILL_LEVELS,
  CUSTOMER_SPORTS,
  type Customer,
} from "./mockData";

const field =
  "w-full rounded-lg border border-border bg-dark2 px-3 py-2 text-sm outline-none focus:border-orange";
const inputField =
  "w-full rounded-lg border border-border bg-dark2 px-3 py-2 text-sm text-cream outline-none accent-orange focus:border-orange";
const labelCls = "mb-1 block text-[11px] font-semibold tracking-wide text-cream-dim uppercase";

type AddCustomerDrawerProps = {
  open: boolean;
  onClose: () => void;
  onCreate: (draft: Omit<Customer, "id">) => void;
};

type FormState = {
  name: string;
  phone: string;
  email: string;
  sport: string;
  skillLevel: string;
};

function emptyForm(): FormState {
  return {
    name: "",
    phone: "",
    email: "",
    sport: "Badminton",
    skillLevel: "Beginner",
  };
}

export default function AddCustomerDrawer({ open, onClose, onCreate }: AddCustomerDrawerProps) {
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
      setError("Full name is required.");
      return;
    }
    if (!form.phone.trim()) {
      setError("Phone is required.");
      return;
    }
    if (form.email.trim() && !form.email.includes("@")) {
      setError("Enter a valid email address.");
      return;
    }
    onCreate({
      name: form.name.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      totalSpend: 0,
      lastVisit: new Date().toISOString().slice(0, 10),
      status: "Active",
      sport: form.sport,
      skillLevel: form.skillLevel,
    });
  }

  return (
    <div className="fixed inset-0 z-[80] flex justify-end">
      <button type="button" className="absolute inset-0 scrim" aria-label="Close" onClick={onClose} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-customer-title"
        className="relative z-[81] flex h-full w-full max-w-md flex-col border-l border-border bg-dark"
      >
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div>
            <h2
              id="add-customer-title"
              className="font-[family-name:var(--font-syne)] text-2xl font-extrabold text-cream"
            >
              Add Customer
            </h2>
            <p className="mt-1 text-sm text-cream-dim">Create a player profile for this venue.</p>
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
            <label className={labelCls} htmlFor="ac-name">
              Full name
            </label>
            <input
              id="ac-name"
              className={inputField}
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              placeholder="e.g. Rohan Mehta"
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="ac-phone">
              Phone
            </label>
            <input
              id="ac-phone"
              type="tel"
              className={inputField}
              value={form.phone}
              onChange={(e) => set("phone", e.target.value)}
              placeholder="+91 98765 43210"
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="ac-email">
              Email
            </label>
            <input
              id="ac-email"
              type="email"
              className={inputField}
              value={form.email}
              onChange={(e) => set("email", e.target.value)}
              placeholder="optional"
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="ac-sport">
              Sport
            </label>
            <OperateSelect
              id="ac-sport"
              className={field}
              value={form.sport}
              onChange={(sport) => set("sport", sport)}
              options={CUSTOMER_SPORTS.map((s) => ({ value: s, label: s }))}
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="ac-skill">
              Skill level
            </label>
            <OperateSelect
              id="ac-skill"
              className={field}
              value={form.skillLevel}
              onChange={(skillLevel) => set("skillLevel", skillLevel)}
              options={CUSTOMER_SKILL_LEVELS.map((s) => ({ value: s, label: s }))}
            />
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
            Add Customer
          </button>
        </div>
      </aside>
    </div>
  );
}
