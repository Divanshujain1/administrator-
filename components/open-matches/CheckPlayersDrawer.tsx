"use client";

import { useEffect } from "react";
import { useBodyScrollLock } from "@/components/shell/useBodyScrollLock";
import type { MatchPlayer, OpenMatch } from "./mockData";

type CheckPlayersDrawerProps = {
  match: OpenMatch | null;
  onClose: () => void;
  onToggle: (playerId: string) => void;
};

function initial(name: string): string {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "?";
}

export default function CheckPlayersDrawer({
  match,
  onClose,
  onToggle,
}: CheckPlayersDrawerProps) {
  useBodyScrollLock(Boolean(match));

  useEffect(() => {
    if (!match) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [match, onClose]);

  if (!match) return null;

  return (
    <div className="fixed inset-0 z-[90] flex justify-end">
      <button type="button" className="absolute inset-0 scrim" aria-label="Close" onClick={onClose} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="om-check-title"
        className="relative z-[91] flex h-full w-full max-w-md flex-col border-l border-border bg-dark"
      >
        <div className="border-b border-border px-5 py-4">
          <h2
            id="om-check-title"
            className="font-[family-name:var(--font-syne)] text-xl font-extrabold text-cream"
          >
            Check players
          </h2>
          <p className="mt-1 text-sm text-cream-dim">{match.title}</p>
        </div>
        <div className="flex-1 space-y-2 overflow-y-auto px-5 py-4">
          {match.players.length === 0 ? (
            <p className="text-sm text-cream-dim">No players joined yet.</p>
          ) : (
            match.players.map((p: MatchPlayer) => (
              <div
                key={p.id}
                className="flex items-center gap-3 rounded-lg border border-border bg-dark2 px-3 py-2"
              >
                <span
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-orange/20 text-[11px] font-bold text-orange"
                  aria-hidden
                >
                  {initial(p.name)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-cream">{p.name}</p>
                  <p className="text-[11px] text-cream-dim">
                    {p.checkedIn ? "Checked in" : "Not checked in"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onToggle(p.id)}
                  className={[
                    "rounded border px-2.5 py-1 text-[11px] font-semibold",
                    p.checkedIn
                      ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                      : "border-border text-cream hover:border-orange/40 hover:text-orange",
                  ].join(" ")}
                >
                  {p.checkedIn ? "Checked in" : "Check in"}
                </button>
              </div>
            ))
          )}
        </div>
        <div className="border-t border-border px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-lg border border-border px-3.5 py-2.5 text-sm font-medium text-cream-dim hover:text-cream"
          >
            Done
          </button>
        </div>
      </aside>
    </div>
  );
}
