"use client";

import { useEffect, useState } from "react";
import OperateSelect from "@/components/shell/OperateSelect";
import { useBodyScrollLock } from "@/components/shell/useBodyScrollLock";
import {
  MOCK_CUSTOMERS,
  type MatchPlayer,
  type PlayerPaymentStatus,
} from "./mockData";

const field =
  "w-full rounded-lg border border-border bg-dark2 px-3 py-2 text-sm outline-none focus:border-orange";
const labelCls = "mb-1 block text-[11px] font-semibold tracking-wide text-cream-dim uppercase";

type AddPlayerModalProps = {
  open: boolean;
  existingNames: string[];
  onClose: () => void;
  onAdd: (player: Omit<MatchPlayer, "id">) => void;
  onComingSoon: (label: string) => void;
};

export default function AddPlayerModal({
  open,
  existingNames,
  onClose,
  onAdd,
  onComingSoon,
}: AddPlayerModalProps) {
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

  const available = MOCK_CUSTOMERS.filter((c) => !existingNames.includes(c.name));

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
    <div className="fixed inset-0 z-[95] flex items-center justify-center p-4">
      <button
        type="button"
        className="absolute inset-0 bg-black/60 backdrop-blur-md"
        aria-label="Close"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-player-title"
        className="relative z-[96] flex max-h-[min(90vh,840px)] w-full max-w-sm flex-col overflow-hidden rounded-lg border border-border bg-dark shadow-xl"
      >
        <div className="shrink-0 border-b border-border px-5 py-4">
          <h2
            id="add-player-title"
            className="font-[family-name:var(--font-syne)] text-lg font-extrabold text-cream"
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
              onClick={() => onComingSoon("Create customer")}
            >
              Create customer — coming soon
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
            className="flex-1 rounded-lg bg-orange px-3.5 py-2.5 text-sm font-bold text-black hover:bg-[#ff5500]"
          >
            Add Player
          </button>
        </div>
      </div>
    </div>
  );
}
