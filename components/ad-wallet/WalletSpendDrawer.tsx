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

export type SpendActionType = "Reserved" | "Spent";

type WalletSpendDrawerProps = {
  open: boolean;
  available: number;
  campaignOptions: string[];
  onClose: () => void;
  onSubmit: (payload: {
    type: SpendActionType;
    amount: number;
    campaign: string;
    note: string;
  }) => boolean;
};

export default function WalletSpendDrawer({
  open,
  available,
  campaignOptions,
  onClose,
  onSubmit,
}: WalletSpendDrawerProps) {
  const [type, setType] = useState<SpendActionType>("Spent");
  const [amount, setAmount] = useState("");
  const [campaign, setCampaign] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  useBodyScrollLock(open);

  useEffect(() => {
    if (!open) return;
    setType("Spent");
    setAmount("");
    setCampaign(campaignOptions[0] ?? "");
    setNote("");
    setError(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose, campaignOptions]);

  if (!open) return null;

  function submit(e: FormEvent) {
    e.preventDefault();
    const n = Number(amount.replace(/,/g, ""));
    if (!Number.isFinite(n) || n <= 0) {
      setError("Enter a valid amount greater than zero.");
      return;
    }
    const ok = onSubmit({
      type,
      amount: Math.round(n),
      campaign: campaign || "Unassigned",
      note: note.trim(),
    });
    if (!ok) {
      setError("Insufficient wallet balance.");
    }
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
        aria-labelledby="wallet-spend-title"
        className="relative z-[81] flex h-full w-full max-w-md flex-col border-l border-border bg-dark"
      >
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div>
            <p className="text-[10px] font-semibold tracking-wide text-orange uppercase">
              Grow
            </p>
            <h2
              id="wallet-spend-title"
              className="mt-1 font-[family-name:var(--font-syne)] text-2xl font-extrabold text-cream"
            >
              Reserve / Record Spend
            </h2>
            <p className="mt-1 text-sm text-cream-dim">
              Available: {formatInr(available)} · mock action only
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
          <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
            <div>
              <label className={labelCls}>Action type</label>
              <OperateSelect
                aria-label="Action type"
                className={field}
                value={type}
                onChange={(t) => setType(t as SpendActionType)}
                options={[
                  { value: "Spent", label: "Record spend" },
                  { value: "Reserved", label: "Reserve budget" },
                ]}
              />
            </div>
            <div>
              <label htmlFor="spend-amount" className={labelCls}>
                Amount (INR)
              </label>
              <input
                id="spend-amount"
                type="number"
                min={1}
                step={1}
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  setError(null);
                }}
                className={inputField}
                required
              />
            </div>
            <div>
              <label className={labelCls}>Campaign</label>
              <OperateSelect
                aria-label="Campaign"
                className={field}
                value={campaign}
                onChange={setCampaign}
                options={[
                  { value: "", label: "Unassigned" },
                  ...campaignOptions.map((c) => ({ value: c, label: c })),
                ]}
              />
            </div>
            <div>
              <label htmlFor="spend-note" className={labelCls}>
                Note
              </label>
              <input
                id="spend-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className={inputField}
                placeholder="Optional note"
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
              {type === "Reserved" ? "Reserve" : "Record Spend"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
