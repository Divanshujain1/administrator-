"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import PlayerCard from "@/components/people/PlayerCard";
import type { DiscoverPlayer } from "@/lib/people";

const SWIPE_THRESHOLD = 110;

type Decision = "skip" | "play";

export default function SwipeDeck({
  players,
  index,
  busy,
  canUndo,
  canPlay,
  onSkip,
  onPlay,
  onUndo,
  onRefresh,
}: {
  players: DiscoverPlayer[];
  index: number;
  busy: boolean;
  canUndo: boolean;
  canPlay: boolean;
  onSkip: (player: DiscoverPlayer) => Promise<void>;
  onPlay: (player: DiscoverPlayer) => Promise<void>;
  onUndo: () => Promise<void>;
  onRefresh: () => void;
}) {
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [animating, setAnimating] = useState(false);
  const startRef = useRef<{ x: number; y: number } | null>(null);
  const offsetRef = useRef(offset);
  offsetRef.current = offset;
  const locked = busy || animating;

  const current = players[index] ?? null;
  const done = !current;

  const animateOut = useCallback(async (direction: Decision, player: DiscoverPlayer) => {
    setAnimating(true);
    const x = direction === "play" ? window.innerWidth + 120 : -window.innerWidth - 120;
    setOffset({ x, y: 0 });
    await new Promise((resolve) => setTimeout(resolve, 220));
    try {
      if (direction === "play") await onPlay(player);
      else await onSkip(player);
    } finally {
      setOffset({ x: 0, y: 0 });
      setAnimating(false);
    }
  }, [onPlay, onSkip]);

  const trigger = useCallback(
    async (direction: Decision) => {
      if (locked || !current) return;
      if (direction === "play" && !canPlay) return;
      await animateOut(direction, current);
    },
    [animateOut, locked, canPlay, current],
  );

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        void trigger("skip");
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        void trigger("play");
      } else if (event.key === "Backspace" && canUndo) {
        event.preventDefault();
        void onUndo();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [canUndo, onUndo, trigger]);

  function onPointerDown(event: React.PointerEvent) {
    if (locked || !current) return;
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    startRef.current = { x: event.clientX, y: event.clientY };
    setDragging(true);
  }

  function onPointerMove(event: React.PointerEvent) {
    if (!startRef.current || !dragging) return;
    setOffset({
      x: event.clientX - startRef.current.x,
      y: (event.clientY - startRef.current.y) * 0.25,
    });
  }

  function onPointerUp() {
    if (!startRef.current) return;
    const { x } = offsetRef.current;
    startRef.current = null;
    setDragging(false);
    if (x > SWIPE_THRESHOLD) void trigger("play");
    else if (x < -SWIPE_THRESHOLD) void trigger("skip");
    else setOffset({ x: 0, y: 0 });
  }

  const rotation = offset.x / 28;
  const skipOpacity = Math.min(1, Math.max(0, -offset.x / SWIPE_THRESHOLD));
  const playOpacity = Math.min(1, Math.max(0, offset.x / SWIPE_THRESHOLD));

  if (done) {
    return (
      <div className="people-stage">
        <div className="people-deck-empty">
          <h3>No more players nearby</h3>
          <p>Check back soon, or refresh to see if anyone new showed up.</p>
          <button type="button" className="btn btn-primary" onClick={onRefresh}>
            Refresh
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="people-stage">
      <div
        className="people-deck"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <PlayerCard
          player={current}
          skipOpacity={skipOpacity}
          playOpacity={playOpacity}
          dragStyle={{
            transform: `translate(${offset.x}px, ${offset.y}px) rotate(${rotation}deg)`,
            transition: dragging ? "none" : "transform .22s ease",
          }}
        />
      </div>
      <div className="people-actions">
        <button
          type="button"
          className="people-action undo"
          aria-label="Undo skip"
          disabled={!canUndo || locked}
          onClick={() => void onUndo()}
        >
          ↺
        </button>
        <button
          type="button"
          className="people-action"
          aria-label="Skip"
          disabled={locked}
          onClick={() => void trigger("skip")}
        >
          ✕
        </button>
        <button
          type="button"
          className="people-action play"
          aria-label="Send play call"
          disabled={locked || !canPlay}
          onClick={() => void trigger("play")}
        >
          Play
        </button>
      </div>
      <p className="people-hint">
        {canPlay
          ? "Drag or use ← Skip · → Play · Backspace Undo"
          : "No shared sport — open their profile to pick one, or skip"}
      </p>
    </div>
  );
}
