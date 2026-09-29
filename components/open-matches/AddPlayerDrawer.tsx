"use client";

import { useEffect, useState } from "react";
import OperateSelect from "@/components/shell/OperateSelect";
import { useBodyScrollLock } from "@/components/shell/useBodyScrollLock";
import {
  type MatchPlayer,
  type MockCustomer,
  type PlayerPaymentStatus,
} from "./mockData";

const field =
  "w-full rounded-lg border border-border bg-dark2 px-3 py-2 text-sm outline-none focus:border-orange";
const labelCls = "mb-1 block text-[11px] font-semibold tracking-wide text-cream-dim uppercase";

type AddPlayerDrawerProps = {
  open: boolean;
  customers: MockCustomer[];
  existingNames: string[];
  onClose: () => void;
  onAdd: (player: Omit<MatchPlayer, "id">) => void;
  onCreateCustomer: () => void;
};

export default function AddPlayerDrawer({
  open,
  customers,
  existingNames,
  onClose,
  onAdd,
  onCreateCustomer,
}: AddPlayerDrawerProps) {
  const [customerId, setCustomerId] = useState("");
  const [payment, setPayment] = useState<PlayerPaymentStatus>("Pending");
  const [error, setError] = useState<string | null>(null);
  useBodyScrollLock(open);

  useEffect(() => {
    if (!open) return;
    setCustomerId("");
    setPayment("Pending");
    setError(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const available = customers.filter((c) => !existingNames.includes(c.name));

  function submit() {
    const customer = available.find((c) => c.id === customerId);
    if (!customer) {
      setError("Select a player.");
      return;
    }
    onAdd({
      name: customer.name,
      paymentStatus: payment,
      joinedAt: new Date().toISOString(),
    });
  }

  return (
    <div className="fixed inset-0 z-[95] flex justify-end">
      <button
        type="button"
        className="absolute inset-0 scrim"
        aria-label="Close"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-player-title"
        className="relative z-[96] flex h-full w-full max-w-md flex-col border-l border-border bg-dark"
      >
        <div className="shrink-0 border-b border-border px-5 py-4">
          <h2
            id="add-player-title"
            className="font-[family-name:var(--font-syne)] text-xl font-extrabold text-cream"
          >
            Add Player
          </h2>
        </div>
        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
          {error ? (
            <p className="rounded-lg border border-red-500/40 bg-red-500/15 px-3 py-2 text-sm text-red-300">
              {error}
            </p>
          ) : null}
          <div>
            <label className={labelCls} htmlFor="ap-player">
              Player
            </label>
            <OperateSelect
              id="ap-player"
              className={field}
              value={customerId}
              onChange={setCustomerId}
              options={[
                { value: "", label: "Select player" },
                ...available.map((c) => ({ value: c.id, label: c.name })),
              ]}
            />
            <button
              type="button"
              className="mt-1.5 text-[11px] text-orange hover:underline"
              onClick={onCreateCustomer}
            >
              Create customer
            </button>
          </div>
          <div>
            <label className={labelCls} htmlFor="ap-pay">
              Payment
            </label>
            <OperateSelect
              id="ap-pay"
              className={field}
              value={payment}
              onChange={(v) => setPayment(v as PlayerPaymentStatus)}
              options={[
                { value: "Pending", label: "Pending" },
                { value: "Paid", label: "Paid" },
              ]}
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
            Add Player
          </button>
        </div>
      </div>
    </div>
  );
}
