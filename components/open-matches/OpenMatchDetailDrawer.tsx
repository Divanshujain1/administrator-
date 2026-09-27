"use client";

import { useEffect, useState } from "react";
import { useBodyScrollLock } from "@/components/shell/useBodyScrollLock";
import OpenMatchStatusChip from "./OpenMatchStatusChip";
import PlayerList from "./PlayerList";
import AddPlayerDrawer from "./AddPlayerDrawer";
import {
  displayStatus,
  formatDisplayDate,
  formatInr,
  formatTime12,
  joinedRevenue,
  potentialRevenue,
  remainingSpots,
  type MatchPlayer,
  type OpenMatch,
} from "./mockData";

type OpenMatchDetailDrawerProps = {
  match: OpenMatch | null;
  customers: { id: string; name: string }[];
  onClose: () => void;
  onAddPlayer: (player: Omit<MatchPlayer, "id">) => void;
  onRequestCancel: () => void;
  onEndMatch: () => void;
  onCloseMatch: () => void;
  onViewPlayers: () => void;
  onViewSummary: () => void;
  onViewDetails: () => void;
  onCheckPlayers: () => void;
  onCreateCustomer: () => void;
};

export default function OpenMatchDetailDrawer({
  match,
  customers,
  onClose,
  onAddPlayer,
  onRequestCancel,
  onEndMatch,
  onCloseMatch,
  onViewPlayers,
  onViewSummary,
  onViewDetails,
  onCheckPlayers,
  onCreateCustomer,
}: OpenMatchDetailDrawerProps) {
  const [addOpen, setAddOpen] = useState(false);
  useBodyScrollLock(Boolean(match));

  useEffect(() => {
    if (!match) {
      setAddOpen(false);
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !addOpen) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [match, onClose, addOpen]);

  if (!match) return null;

  const current = match;
  const status = displayStatus(current);
  const joined = current.players.length;
  const remaining = remainingSpots(current);
  const pct =
    current.capacity > 0 ? Math.min(100, Math.round((joined / current.capacity) * 100)) : 0;
  const paidRev = joinedRevenue(current);
  const potRev = potentialRevenue(current);

  function actions() {
    if (current.status === "Cancelled") {
      return (
        <button type="button" onClick={onViewDetails} className={actionBtn}>
          View Details
        </button>
      );
    }
    if (current.status === "Completed") {
      return (
        <>
          <button type="button" onClick={onViewPlayers} className={actionBtn}>
            View Players
          </button>
          <button type="button" onClick={onViewSummary} className={actionBtn}>
            View Summary
          </button>
        </>
      );
    }
    if (current.status === "Live" || status === "Live") {
      return (
        <>
          <button type="button" onClick={onCheckPlayers} className={actionBtn}>
            Check Players
          </button>
          <button type="button" onClick={onEndMatch} className={actionBtn}>
            End Match
          </button>
        </>
      );
    }
    if (status === "Full") {
      return (
        <>
          <button type="button" onClick={onViewPlayers} className={actionBtn}>
            View Players
          </button>
          <button type="button" onClick={onCloseMatch} className={actionBtn}>
            Close Match
          </button>
          <button type="button" onClick={onRequestCancel} className={actionBtn}>
            Cancel Match
          </button>
        </>
      );
    }
    return (
      <>
        {current.status !== "Draft" ? (
          <button
            type="button"
            onClick={() => {
              if (remaining <= 0) return;
              setAddOpen(true);
            }}
            className={actionBtn}
          >
            Add Player
          </button>
        ) : null}
        <button type="button" onClick={onCloseMatch} className={actionBtn}>
          Close Match
        </button>
        <button type="button" onClick={onRequestCancel} className={actionBtn}>
          Cancel Match
        </button>
      </>
    );
  }

  return (
    <>
      <div className="fixed inset-0 z-[80] flex justify-end">
        <button type="button" className="absolute inset-0 scrim" aria-label="Close" onClick={onClose} />
        <aside
          role="dialog"
          aria-modal="true"
          aria-labelledby="om-drawer-title"
          className="relative z-[81] flex h-full w-full max-w-md flex-col border-l border-border bg-dark"
        >
          <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
            <div>
              <p className="text-[10px] font-semibold tracking-wide text-orange uppercase">
                Open Match
              </p>
              <h2
                id="om-drawer-title"
                className="mt-1 font-[family-name:var(--font-syne)] text-2xl font-extrabold text-cream"
              >
                {current.title}
              </h2>
              <p className="mt-0.5 text-sm text-cream-dim">{current.id}</p>
              <div className="mt-2">
                <OpenMatchStatusChip status={status} />
              </div>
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

          <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4 text-sm">
            <section>
              <h3 className="mb-2 text-[11px] font-semibold tracking-wide text-cream-dim uppercase">
                Match details
              </h3>
              <dl className="grid grid-cols-2 gap-2">
                <div>
                  <dt className="text-[10px] text-cream-dim uppercase">Sport</dt>
                  <dd className="text-cream">{current.sport}</dd>
                </div>
                <div>
                  <dt className="text-[10px] text-cream-dim uppercase">Level</dt>
                  <dd className="text-cream">{current.level}</dd>
                </div>
                <div>
                  <dt className="text-[10px] text-cream-dim uppercase">Date</dt>
                  <dd className="text-cream">{formatDisplayDate(current.date)}</dd>
                </div>
                <div>
                  <dt className="text-[10px] text-cream-dim uppercase">Duration</dt>
                  <dd className="text-cream">{current.durationMinutes} min</dd>
                </div>
                <div>
                  <dt className="text-[10px] text-cream-dim uppercase">Start</dt>
                  <dd className="text-cream">{formatTime12(current.startTime)}</dd>
                </div>
                <div>
                  <dt className="text-[10px] text-cream-dim uppercase">End</dt>
                  <dd className="text-cream">{formatTime12(current.endTime)}</dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-[10px] text-cream-dim uppercase">Facility</dt>
                  <dd className="text-cream">{current.facilityName}</dd>
                </div>
              </dl>
            </section>

            <section>
              <h3 className="mb-2 text-[11px] font-semibold tracking-wide text-cream-dim uppercase">
                Player capacity
              </h3>
              <p className="text-cream">
                Capacity {current.capacity} · Joined {joined} · Remaining {remaining}
              </p>
              <div
                className="mt-2 h-1.5 overflow-hidden rounded-full bg-dark2"
                role="progressbar"
                aria-valuenow={pct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`${joined} of ${current.capacity} players joined`}
              >
                <div className="h-full rounded-full bg-orange" style={{ width: `${pct}%` }} />
              </div>
            </section>

            <section>
              <h3 className="mb-2 text-[11px] font-semibold tracking-wide text-cream-dim uppercase">
                Pricing
              </h3>
              <dl className="grid grid-cols-1 gap-1">
                <div className="flex justify-between gap-2">
                  <dt className="text-cream-dim">Price per player</dt>
                  <dd className="text-cream">{formatInr(current.pricePerPlayer)}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-cream-dim">Joined revenue</dt>
                  <dd className="text-cream">{formatInr(paidRev)}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-cream-dim">Potential revenue</dt>
                  <dd className="text-cream">{formatInr(potRev)}</dd>
                </div>
              </dl>
            </section>

            <section>
              <h3 className="mb-2 text-[11px] font-semibold tracking-wide text-cream-dim uppercase">
                Players
              </h3>
              <PlayerList players={current.players} />
            </section>

            <section>
              <h3 className="mb-2 text-[11px] font-semibold tracking-wide text-cream-dim uppercase">
                Host / source
              </h3>
              <p className="text-cream">Hosted by: {current.host}</p>
              <p className="text-cream-dim">Source: {current.source}</p>
            </section>

            {(current.notes || current.description) && (
              <section>
                <h3 className="mb-2 text-[11px] font-semibold tracking-wide text-cream-dim uppercase">
                  Notes
                </h3>
                {current.description ? (
                  <p className="text-cream-dim">{current.description}</p>
                ) : null}
                {current.notes ? <p className="mt-1 text-cream">{current.notes}</p> : null}
              </section>
            )}
          </div>

          <div className="space-y-2 border-t border-border px-5 py-4">
            <p className="text-[11px] font-semibold tracking-wide text-cream-dim uppercase">Actions</p>
            <div className="flex flex-wrap gap-2">{actions()}</div>
          </div>
        </aside>
      </div>

      <AddPlayerDrawer
        open={addOpen}
        customers={customers}
        existingNames={current.players.map((p) => p.name)}
        onClose={() => setAddOpen(false)}
        onAdd={(p) => {
          if (remainingSpots(current) <= 0) {
            setAddOpen(false);
            return;
          }
          onAddPlayer(p);
          setAddOpen(false);
        }}
        onCreateCustomer={onCreateCustomer}
      />
    </>
  );
}

const actionBtn =
  "rounded border border-border bg-dark2 px-2.5 py-1.5 text-xs font-semibold text-cream hover:border-orange/40 hover:text-orange";
