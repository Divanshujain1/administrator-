"use client";

import { useEffect } from "react";
import { useBodyScrollLock } from "@/components/shell/useBodyScrollLock";
import {
  formatDisplayDate,
  formatInr,
  formatTime12,
  joinedRevenue,
  type OpenMatch,
} from "./mockData";

type CancelMatchConfirmProps = {
  match: OpenMatch | null;
  onCancel: () => void;
  onConfirm: () => void;
};

export default function CancelMatchConfirm({
  match,
  onCancel,
  onConfirm,
}: CancelMatchConfirmProps) {
  useBodyScrollLock(Boolean(match));

  useEffect(() => {
    if (!match) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [match, onCancel]);

  if (!match) return null;

  const paid = joinedRevenue(match);

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
      <button type="button" className="absolute inset-0 bg-black/70" aria-label="Keep match" onClick={onCancel} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cancel-match-title"
        className="relative z-[91] w-full max-w-md rounded-lg border border-border bg-dark p-5"
      >
        <h2
          id="cancel-match-title"
          className="font-[family-name:var(--font-syne)] text-lg font-extrabold text-cream"
        >
          Cancel this open match?
        </h2>
        <div className="mt-4 space-y-1.5 rounded-lg border border-border bg-dark2 px-3 py-3 text-sm text-cream">
          <p>
            <span className="text-cream-dim">Match: </span>
            {match.title}
          </p>
          <p>
            <span className="text-cream-dim">Date / time: </span>
            {formatDisplayDate(match.date)} · {formatTime12(match.startTime)} –{" "}
            {formatTime12(match.endTime)}
          </p>
          <p>
            <span className="text-cream-dim">Facility: </span>
            {match.facilityName}
          </p>
          <p>
            <span className="text-cream-dim">Joined players: </span>
            {match.players.length}
          </p>
          <p>
            <span className="text-cream-dim">Paid amount: </span>
            {formatInr(paid)}
          </p>
        </div>
        <div className="mt-5 flex gap-2">
          <button
            type="button"
            onClick={onConfirm}
            className="flex-1 rounded-lg border border-red-500/40 bg-red-500/15 px-3.5 py-2.5 text-sm font-semibold text-red-300 hover:bg-red-500/25"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 rounded-lg bg-orange px-3.5 py-2.5 text-sm font-bold text-black hover:bg-[#ff5500]"
          >
            Keep Match
          </button>
        </div>
      </div>
    </div>
  );
}
