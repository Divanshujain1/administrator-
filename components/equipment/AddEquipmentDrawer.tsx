"use client";

import { useEffect, useState } from "react";
import OperateSelect from "@/components/shell/OperateSelect";
import { useBodyScrollLock } from "@/components/shell/useBodyScrollLock";
import {
  EQUIPMENT_CATEGORIES,
  EQUIPMENT_CONDITIONS,
  type EquipmentCondition,
  type EquipmentItem,
} from "./mockData";

const field =
  "w-full rounded-lg border border-border bg-dark2 px-3 py-2 text-sm outline-none focus:border-orange";
const inputField =
  "w-full rounded-lg border border-border bg-dark2 px-3 py-2 text-sm text-cream outline-none accent-orange focus:border-orange";
const labelCls = "mb-1 block text-[11px] font-semibold tracking-wide text-cream-dim uppercase";

type AddEquipmentDrawerProps = {
  open: boolean;
  onClose: () => void;
  onCreate: (draft: Omit<EquipmentItem, "id">) => void;
};

type FormState = {
  name: string;
  category: string;
  inventory: string;
  rental: string;
  deposit: string;
  condition: EquipmentCondition;
  lastService: string;
};

function emptyForm(): FormState {
  return {
    name: "",
    category: "Racquet",
    inventory: "4",
    rental: "100",
    deposit: "500",
    condition: "Good",
    lastService: new Date().toISOString().slice(0, 10),
  };
}

export default function AddEquipmentDrawer({
  open,
  onClose,
  onCreate,
}: AddEquipmentDrawerProps) {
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
      setError("Asset name is required.");
      return;
    }
    const inventory = Number(form.inventory);
    if (!Number.isFinite(inventory) || inventory < 1) {
      setError("Inventory must be at least 1.");
      return;
    }
    onCreate({
      name: form.name.trim(),
      category: form.category,
      inventory,
      available: inventory,
      issued: 0,
      rental: Number(form.rental) || 0,
      deposit: Number(form.deposit) || 0,
      condition: form.condition,
      lastService: form.lastService,
    });
  }

  return (
    <div className="fixed inset-0 z-[80] flex justify-end">
      <button type="button" className="absolute inset-0 scrim" aria-label="Close" onClick={onClose} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-equipment-title"
        className="relative z-[81] flex h-full w-full max-w-md flex-col border-l border-border bg-dark"
      >
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div>
            <h2
              id="add-equipment-title"
              className="font-[family-name:var(--font-syne)] text-2xl font-extrabold text-cream"
            >
              Add Equipment
            </h2>
            <p className="mt-1 text-sm text-cream-dim">Add an asset to the rental inventory.</p>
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
            <label className={labelCls} htmlFor="ae-name">
              Asset name
            </label>
            <input
              id="ae-name"
              className={inputField}
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              placeholder="e.g. Table Tennis Bat"
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="ae-category">
              Category
            </label>
            <OperateSelect
              id="ae-category"
              className={field}
              value={form.category}
              onChange={(category) => set("category", category)}
              options={EQUIPMENT_CATEGORIES.map((c) => ({ value: c, label: c }))}
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="ae-inventory">
              Inventory
            </label>
            <input
              id="ae-inventory"
              type="number"
              min={1}
              className={inputField}
              value={form.inventory}
              onChange={(e) => set("inventory", e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls} htmlFor="ae-rental">
                Rental (₹/hr)
              </label>
              <input
                id="ae-rental"
                type="number"
                min={0}
                className={inputField}
                value={form.rental}
                onChange={(e) => set("rental", e.target.value)}
              />
            </div>
            <div>
              <label className={labelCls} htmlFor="ae-deposit">
                Deposit (₹)
              </label>
              <input
                id="ae-deposit"
                type="number"
                min={0}
                className={inputField}
                value={form.deposit}
                onChange={(e) => set("deposit", e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className={labelCls} htmlFor="ae-condition">
              Condition
            </label>
            <OperateSelect
              id="ae-condition"
              className={field}
              value={form.condition}
              onChange={(condition) => set("condition", condition as EquipmentCondition)}
              options={EQUIPMENT_CONDITIONS.map((c) => ({ value: c, label: c }))}
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="ae-service">
              Last service
            </label>
            <input
              id="ae-service"
              type="date"
              className={inputField}
              value={form.lastService}
              onChange={(e) => set("lastService", e.target.value)}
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
            Add Equipment
          </button>
        </div>
      </aside>
    </div>
  );
}
