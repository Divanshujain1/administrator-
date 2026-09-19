"use client";

import { useState } from "react";
import OpenMatchStatusChip from "./OpenMatchStatusChip";
import {
  displayStatus,
  formatDisplayDate,
  formatInr,
  formatTime12,
  remainingSpots,
  type OpenMatch,
} from "./mockData";

type OpenMatchCardProps = {
  match: OpenMatch;
  selected: boolean;
  onView: () => void;
  onComingSoon: (label: string) => void;
};

export default function OpenMatchCard({
  match,
  selected,
  onView,
  onComingSoon,
}: OpenMatchCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const joined = match.players.length;
  const remaining = remainingSpots(match);
  const pct = match.capacity > 0 ? Math.min(100, Math.round((joined / match.capacity) * 100)) : 0;
  const status = displayStatus(match);

  return (
    <article
      className={[
        "flex flex-col rounded-lg border border-border bg-dark p-4 transition-colors",
        selected ? "border-orange/50 bg-orange-dim" : "hover:border-orange/30",
      ].join(" ")}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-[family-name:var(--font-syne)] text-base font-extrabold text-cream">
            {match.title}
          </h3>
          <p className="mt-0.5 text-[11px] text-cream-dim">{match.id}</p>
        </div>
        <OpenMatchStatusChip status={status} />
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
        <div>
          <dt className="text-[10px] tracking-wide text-cream-dim uppercase">Sport</dt>
          <dd className="text-cream">{match.sport}</dd>
        </div>
        <div>
          <dt className="text-[10px] tracking-wide text-cream-dim uppercase">Level</dt>
          <dd className="text-cream">{match.level}</dd>
        </div>
        <div className="col-span-2">
          <dt className="text-[10px] tracking-wide text-cream-dim uppercase">Date / time</dt>
          <dd className="text-cream">
            {formatDisplayDate(match.date)} · {formatTime12(match.startTime)} –{" "}
            {formatTime12(match.endTime)}
          </dd>
        </div>
        <div className="col-span-2">
          <dt className="text-[10px] tracking-wide text-cream-dim uppercase">Facility</dt>
          <dd className="text-cream">{match.facilityName}</dd>
        </div>
      </dl>

      <div className="mt-3">
        <div className="flex items-baseline justify-between gap-2 text-sm">
          <p className="font-semibold text-cream">
            {joined} / {match.capacity} players
          </p>
          <p className="text-cream-dim">{formatInr(match.pricePerPlayer)} / player</p>
        </div>
        <div
          className="mt-2 h-1.5 overflow-hidden rounded-full bg-dark2"
          role="progressbar"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`${joined} of ${match.capacity} players joined`}
        >
          <div className="h-full rounded-full bg-orange" style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-1.5 text-[12px] text-cream-dim">
          {remaining === 0
            ? "No spots remaining"
            : `${remaining} spot${remaining === 1 ? "" : "s"} remaining`}
        </p>
      </div>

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
                className="block w-full rounded px-2 py-1.5 text-left text-xs text-cream hover:bg-black/40"
                onClick={() => {
                  setMenuOpen(false);
                  onComingSoon(label);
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
