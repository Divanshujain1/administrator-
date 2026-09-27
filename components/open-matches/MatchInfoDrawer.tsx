"use client";

import { useEffect } from "react";
import { useBodyScrollLock } from "@/components/shell/useBodyScrollLock";
import PlayerList from "./PlayerList";
import {
  formatDisplayDate,
  formatInr,
  formatTime12,
  joinedRevenue,
  remainingSpots,
  type OpenMatch,
} from "./mockData";

type MatchInfoMode = "players" | "summary" | "details";

type MatchInfoDrawerProps = {
  match: OpenMatch | null;
  mode: MatchInfoMode | null;
  onClose: () => void;
};

const TITLES: Record<MatchInfoMode, string> = {
  players: "Players",
  summary: "Match summary",
  details: "Match details",
};

export default function MatchInfoDrawer({ match, mode, onClose }: MatchInfoDrawerProps) {
  useBodyScrollLock(Boolean(match) && Boolean(mode));

  useEffect(() => {
    if (!match || !mode) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [match, mode, onClose]);

  if (!match || !mode) return null;

  return (
    <div className="fixed inset-0 z-[90] flex justify-end">
      <button type="button" className="absolute inset-0 scrim" aria-label="Close" onClick={onClose} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="om-info-title"
        className="relative z-[91] flex h-full w-full max-w-md flex-col border-l border-border bg-dark"
      >
        <div className="border-b border-border px-5 py-4">
          <h2
            id="om-info-title"
            className="font-[family-name:var(--font-syne)] text-xl font-extrabold text-cream"
          >
            {TITLES[mode]}
          </h2>
          <p className="mt-1 text-sm text-cream-dim">{match.title}</p>
        </div>
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4 text-sm">
          {mode === "players" ? <PlayerList players={match.players} /> : null}
          {mode === "summary" || mode === "details" ? (
            <dl className="grid grid-cols-2 gap-2">
              <div>
                <dt className="text-[10px] text-cream-dim uppercase">Sport</dt>
                <dd className="text-cream">{match.sport}</dd>
              </div>
              <div>
                <dt className="text-[10px] text-cream-dim uppercase">Level</dt>
                <dd className="text-cream">{match.level}</dd>
              </div>
              <div>
                <dt className="text-[10px] text-cream-dim uppercase">Date</dt>
                <dd className="text-cream">{formatDisplayDate(match.date)}</dd>
              </div>
              <div>
                <dt className="text-[10px] text-cream-dim uppercase">Time</dt>
                <dd className="text-cream">
                  {formatTime12(match.startTime)}–{formatTime12(match.endTime)}
                </dd>
              </div>
              <div>
                <dt className="text-[10px] text-cream-dim uppercase">Facility</dt>
                <dd className="text-cream">{match.facilityName}</dd>
              </div>
              <div>
                <dt className="text-[10px] text-cream-dim uppercase">Status</dt>
                <dd className="text-cream">{match.status}</dd>
              </div>
              <div>
                <dt className="text-[10px] text-cream-dim uppercase">Joined</dt>
                <dd className="text-cream">
                  {match.players.length}/{match.capacity} · {remainingSpots(match)} left
                </dd>
              </div>
              <div>
                <dt className="text-[10px] text-cream-dim uppercase">Revenue</dt>
                <dd className="text-cream">{formatInr(joinedRevenue(match))}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-[10px] text-cream-dim uppercase">Host</dt>
                <dd className="text-cream">{match.host}</dd>
              </div>
              {match.description ? (
                <div className="col-span-2">
                  <dt className="text-[10px] text-cream-dim uppercase">Description</dt>
                  <dd className="text-cream-dim">{match.description}</dd>
                </div>
              ) : null}
              {match.notes ? (
                <div className="col-span-2">
                  <dt className="text-[10px] text-cream-dim uppercase">Notes</dt>
                  <dd className="text-cream">{match.notes}</dd>
                </div>
              ) : null}
            </dl>
          ) : null}
        </div>
        <div className="border-t border-border px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-lg border border-border px-3.5 py-2.5 text-sm font-medium text-cream-dim hover:text-cream"
          >
            Close
          </button>
        </div>
      </aside>
    </div>
  );
}
