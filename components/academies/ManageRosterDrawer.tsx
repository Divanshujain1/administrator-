"use client";

import { useEffect, useState } from "react";
import OperateSelect from "@/components/shell/OperateSelect";
import { useBodyScrollLock } from "@/components/shell/useBodyScrollLock";
import type { AcademyBatch } from "./mockData";

const field =
  "w-full rounded-lg border border-border bg-dark2 px-3 py-2 text-sm outline-none focus:border-orange";

type ManageRosterDrawerProps = {
  batch: AcademyBatch | null;
  customers: string[];
  onClose: () => void;
  onChangeRoster: (id: string, roster: string[]) => void;
};

export default function ManageRosterDrawer({
  batch,
  customers,
  onClose,
  onChangeRoster,
}: ManageRosterDrawerProps) {
  const [player, setPlayer] = useState("");
  const [error, setError] = useState<string | null>(null);
  useBodyScrollLock(Boolean(batch));

  useEffect(() => {
    if (!batch) return;
    setError(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [batch, onClose]);

  if (!batch) return null;
  const current = batch;
  const available = customers.filter((name) => !current.roster.includes(name));
  const selectedPlayer = available.includes(player) ? player : (available[0] ?? "");

  function addPlayer() {
    if (!selectedPlayer) {
      setError("No available customers to add.");
      return;
    }
    if (current.roster.length >= current.max) {
      setError("Batch is at capacity.");
      return;
    }
    onChangeRoster(current.id, [...current.roster, selectedPlayer]);
    setError(null);
  }

  function removePlayer(name: string) {
    onChangeRoster(
      current.id,
      current.roster.filter((p) => p !== name),
    );
  }

  return (
    <div className="fixed inset-0 z-[80] flex justify-end">
      <button type="button" className="absolute inset-0 scrim" aria-label="Close" onClick={onClose} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="manage-roster-title"
        className="relative z-[81] flex h-full w-full max-w-md flex-col border-l border-border bg-dark"
      >
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div>
            <h2
              id="manage-roster-title"
              className="font-[family-name:var(--font-syne)] text-2xl font-extrabold text-cream"
            >
              Manage Roster
            </h2>
            <p className="mt-1 text-sm text-cream-dim">
              {current.group} · {current.roster.length} / {current.max}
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

        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
          {error ? (
            <p className="rounded-lg border border-red-500/40 bg-red-500/15 px-3 py-2 text-sm text-red-300">
              {error}
            </p>
          ) : null}
          <div className="rounded-lg border border-border bg-dark2 px-3 py-3 text-sm text-cream-dim">
            <p>{current.sport} · {current.coach}</p>
            <p className="mt-1">{current.timing}</p>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold tracking-wide text-cream-dim uppercase" htmlFor="mr-player">
              Add existing customer
            </label>
            <div className="flex gap-2">
              <OperateSelect
                id="mr-player"
                className={field}
                value={selectedPlayer}
                onChange={setPlayer}
                options={
                  available.length
                    ? available.map((name) => ({ value: name, label: name }))
                    : [{ value: "", label: "No customers available", disabled: true }]
                }
              />
              <button
                type="button"
                onClick={addPlayer}
                disabled={!selectedPlayer}
                className="shrink-0 rounded-lg bg-orange px-3 py-2 text-sm font-bold text-ink hover-accent-lift disabled:cursor-not-allowed disabled:opacity-40"
              >
                Add
              </button>
            </div>
          </div>

          <div className="space-y-2">
            {current.roster.length === 0 ? (
              <p className="text-sm text-cream-dim">No players on this roster yet.</p>
            ) : (
              current.roster.map((name) => (
                <div
                  key={name}
                  className="flex items-center justify-between rounded-lg border border-border bg-dark2 px-3 py-2.5"
                >
                  <span className="text-sm font-semibold text-cream">{name}</span>
                  <button
                    type="button"
                    onClick={() => removePlayer(name)}
                    className="text-xs font-semibold text-cream-dim hover:text-cream"
                  >
                    Remove
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="flex shrink-0 gap-2 border-t border-border px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-lg border border-border px-3.5 py-2.5 text-sm font-medium text-cream-dim hover:text-cream"
          >
            Close
          </button>
        </div>
      </aside>
    </div>
  );
}
