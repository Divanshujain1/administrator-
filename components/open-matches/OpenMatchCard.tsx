"use client";

import { useState } from "react";
import OpenMatchStatusChip from "./OpenMatchStatusChip";
import {
  displayStatus,
  remainingSpots,
  type OpenMatch,
} from "./mockData";

type OpenMatchCardProps = {
  match: OpenMatch;
  selected: boolean;
  onView: () => void;
  onMenuAction: (label: string, match: OpenMatch) => void;
};

export default function OpenMatchCard({
  match,
  selected,
  onView,
  onMenuAction,
}: OpenMatchCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const joined = match.players.length;
  const remaining = remainingSpots(match);
  const status = displayStatus(match);

  return (
    <article
      className={[
        "flex flex-col rounded-lg border border-border bg-dark p-4 transition-colors",
        selected ? "border-orange/50 bg-orange-dim" : "hover:border-orange/30",
      ].join(" ")}
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="min-w-0 font-[family-name:var(--font-syne)] text-base font-extrabold text-cream">
          {match.title}
        </h3>
        <OpenMatchStatusChip status={status} />
      </div>

      <p className="mt-3 font-semibold text-cream">
        {joined}/{match.capacity} players
        {remaining > 0 ? ` · ${remaining} left` : ""}
      </p>

      <div className="relative mt-4 flex gap-2 border-t border-border pt-3">
        <button
          type="button"
          onClick={onView}
          className="flex-1 rounded border border-border px-2.5 py-1.5 text-xs font-semibold text-cream hover:border-orange/40 hover:text-orange"
        >
          View Match
        </button>
        <button
          type="button"
          aria-label="More actions"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((v) => !v)}
          className="rounded border border-border px-2.5 py-1.5 text-xs font-semibold text-cream"
        >
          More
        </button>
        {menuOpen ? (
          <div className="absolute right-0 bottom-10 z-10 w-40 rounded-lg border border-border bg-dark2 p-1 shadow-lg">
            {["Duplicate", "Share"].map((label) => (
              <button
                key={label}
                type="button"
                className="block w-full rounded px-2 py-1.5 text-left text-xs text-cream hover:bg-dark2"
                onClick={() => {
                  setMenuOpen(false);
                  onMenuAction(label, match);
                }}
              >
                {label}
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </article>
  );
}
