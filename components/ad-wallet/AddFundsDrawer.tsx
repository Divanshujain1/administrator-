"use client";

import { useEffect, useState, type FormEvent } from "react";
import OperateSelect from "@/components/shell/OperateSelect";
import { useBodyScrollLock } from "@/components/shell/useBodyScrollLock";
import { formatInr } from "./mockData";

const field =
  "w-full rounded-lg border border-border bg-dark2 px-3 py-2 text-sm outline-none focus:border-orange";
const inputField =
  "w-full rounded-lg border border-border bg-dark2 px-3 py-2 text-sm text-cream outline-none accent-orange focus:border-orange";
const labelCls =
  "mb-1 block text-[11px] font-semibold tracking-wide text-cream-dim uppercase";

const PRESETS = [1000, 2500, 5000, 10000] as const;

export type PaymentMethod = "Card" | "UPI" | "Bank Transfer";

type AddFundsDrawerProps = {
  open: boolean;
  onClose: () => void;
  onAdd: (amount: number, method: PaymentMethod) => void;
};

export default function AddFundsDrawer({
  open,
  onClose,
  onAdd,
}: AddFundsDrawerProps) {
  const [preset, setPreset] = useState<number | "custom">(5000);
  const [customAmount, setCustomAmount] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("UPI");
  const [error, setError] = useState<string | null>(null);
  useBodyScrollLock(open);

  useEffect(() => {
    if (!open) return;
    setPreset(5000);
    setCustomAmount("");
    setMethod("UPI");
    setError(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  function resolveAmount(): number | null {
    if (preset === "custom") {
      const n = Number(customAmount.replace(/,/g, ""));
      if (!Number.isFinite(n) || n <= 0) return null;
      return Math.round(n);
    }
    return preset;
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const amount = resolveAmount();
    if (amount === null) {
      setError("Enter a valid amount greater than zero.");
      return;
    }
    onAdd(amount, method);
  }

  return (
    <div className="fixed inset-0 z-[80] flex justify-end">
      <button
        type="button"
        className="absolute inset-0 scrim"
        aria-label="Close"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-funds-title"
        className="relative z-[81] flex h-full w-full max-w-md flex-col border-l border-border bg-dark"
      >
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div>
            <p className="text-[10px] font-semibold tracking-wide text-orange uppercase">
              Grow
            </p>
            <h2
              id="add-funds-title"
              className="mt-1 font-[family-name:var(--font-syne)] text-2xl font-extrabold text-cream"
            >
              Add Funds
            </h2>
            <p className="mt-1 text-sm text-cream-dim">
              Mock top-up — no real payment is processed.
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

        <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
            <div>
              <p className={labelCls}>Amount</p>
              <div className="flex flex-wrap gap-2">
                {PRESETS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => {
                      setPreset(p);
                      setError(null);
                    }}
                    className={[
                      "rounded-lg border px-3 py-2 text-sm font-semibold transition-colors",
                      preset === p
                        ? "border-orange bg-orange-dim text-orange"
                        : "border-border bg-dark2 text-cream hover:border-orange/40",
                    ].join(" ")}
                  >
                    {formatInr(p)}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setPreset("custom");
                    setError(null);
                  }}
                  className={[
                    "rounded-lg border px-3 py-2 text-sm font-semibold transition-colors",
                    preset === "custom"
                      ? "border-orange bg-orange-dim text-orange"
                      : "border-border bg-dark2 text-cream hover:border-orange/40",
                  ].join(" ")}
                >
                  Custom
                </button>
              </div>
              {preset === "custom" ? (
                <input
                  type="number"
                  min={1}
                  step={1}
                  value={customAmount}
                  onChange={(e) => setCustomAmount(e.target.value)}
                  placeholder="Enter amount in INR"
                  className={`${inputField} mt-2`}
                  aria-label="Custom amount"
                />
              ) : null}
            </div>

            <div>
              <label className={labelCls}>Payment method</label>
              <OperateSelect
                aria-label="Payment method"
                className={field}
                value={method}
                onChange={(m) => setMethod(m as PaymentMethod)}
                options={[
                  { value: "Card", label: "Card" },
                  { value: "UPI", label: "UPI" },
                  { value: "Bank Transfer", label: "Bank Transfer" },
                ]}
              />
            </div>

            {error ? (
              <p className="text-sm font-medium text-red-400" role="alert">
                {error}
              </p>
            ) : null}
          </div>

          <div className="flex justify-end gap-2 border-t border-border px-5 py-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-[3px] border border-border px-4 py-2 text-xs font-semibold tracking-wide text-cream uppercase hover:border-orange/40"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-[3px] bg-orange px-4 py-2 font-[family-name:var(--font-syne)] text-xs font-bold tracking-wide text-ink uppercase hover-accent-lift"
            >
              Add Funds
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
