"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import PlayerCard from "@/components/people/PlayerCard";
import type { DiscoverPlayer } from "@/lib/people";

const DISTANCE_THRESHOLD = 80;
const VELOCITY_THRESHOLD = 0.45;
const EXIT_MS = 320;
const FLIP_MS = 820;
const STACK_DEPTH = 3;

type Decision = "skip" | "play";

function kpi(value: number | null | undefined, kind: "pct" | "score" | "count") {
  if (value == null || value <= 0) return "–";
  if (kind === "pct") return `${value}%`;
  if (kind === "score") return Number(value).toFixed(1);
  return String(value);
}

function wait(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

function nextFrame() {
  return new Promise<void>((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  });
}

function CardBack() {
  return (
    <div className="stack-card-back" aria-hidden>
      <div className="stack-card-back-mark">P</div>
      <div className="stack-card-back-word">PACEE</div>
      <div className="stack-card-back-sub">People</div>
    </div>
  );
}

export default function SwipeDeck({
  players,
  index,
  canUndo,
  canPlay,
  sharedSport,
  onSkip,
  onPlay,
  onUndo,
  onRefresh,
  onBlockedPlay,
}: {
  players: DiscoverPlayer[];
  index: number;
  canUndo: boolean;
  canPlay: boolean;
  sharedSport: string | null;
  onSkip: (player: DiscoverPlayer) => void | Promise<void>;
  onPlay: (player: DiscoverPlayer) => void | Promise<void>;
  onUndo: () => void | Promise<void>;
  onRefresh: () => void;
  onBlockedPlay?: () => void;
}) {
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [animating, setAnimating] = useState(false);
  const [exiting, setExiting] = useState<DiscoverPlayer | null>(null);
  const [topFlipY, setTopFlipY] = useState(0);
  const [flipTransition, setFlipTransition] = useState(false);

  const startRef = useRef<{ x: number; y: number } | null>(null);
  const offsetRef = useRef(offset);
  const lastMoveRef = useRef<{ x: number; t: number } | null>(null);
  const velocityRef = useRef(0);
  const frameRef = useRef(0);
  const pendingOffsetRef = useRef<{ x: number; y: number } | null>(null);
  const exitTokenRef = useRef(0);

  offsetRef.current = offset;
  const locked = animating;

  const current = exiting ?? players[index] ?? null;
  const done = !current && !exiting;

  const stackPlayers = useMemo(() => {
    const list: DiscoverPlayer[] = [];
    if (exiting) list.push(exiting);
    const limit = STACK_DEPTH + (exiting ? 1 : 0);
    for (let i = index; i < players.length && list.length < limit; i++) {
      const player = players[i];
      if (!player) break;
      if (exiting && player.id === exiting.id) continue;
      list.push(player);
    }
    return list;
  }, [exiting, index, players]);

  const flushOffset = useCallback(() => {
    frameRef.current = 0;
    if (!pendingOffsetRef.current) return;
    setOffset(pendingOffsetRef.current);
    pendingOffsetRef.current = null;
  }, []);

  const queueOffset = useCallback(
    (nextOffset: { x: number; y: number }) => {
      offsetRef.current = nextOffset;
      pendingOffsetRef.current = nextOffset;
      if (frameRef.current) return;
      frameRef.current = window.requestAnimationFrame(flushOffset);
    },
    [flushOffset],
  );

  useEffect(() => {
    return () => {
      if (frameRef.current) window.cancelAnimationFrame(frameRef.current);
    };
  }, []);

  const snapBack = useCallback(() => {
    setDragging(false);
    setAnimating(false);
    setExiting(null);
    setOffset({ x: 0, y: 0 });
    setTopFlipY(0);
    setFlipTransition(false);
  }, []);

  const animateOut = useCallback(
    async (direction: Decision, player: DiscoverPlayer) => {
      const token = ++exitTokenRef.current;
      setExiting(player);
      setAnimating(true);
      setDragging(false);
      setFlipTransition(false);
      const x = direction === "play" ? window.innerWidth + 180 : -(window.innerWidth + 180);
      setOffset({ x, y: offsetRef.current.y * 0.3 });

      // 1) Wait until the top card is fully off-screen
      await wait(EXIT_MS);
      if (token !== exitTokenRef.current) return;

      if (direction === "play") void onPlay(player);
      else void onSkip(player);

      // 2) Drop the exited card; next card is still face-down
      setExiting(null);
      setOffset({ x: 0, y: 0 });
      setTopFlipY(180);
      setFlipTransition(false);
      await nextFrame();
      if (token !== exitTokenRef.current) return;

      // 3) Slow flip to reveal the new top card
      setFlipTransition(true);
      setTopFlipY(0);
      await wait(FLIP_MS);
      if (token !== exitTokenRef.current) return;

      setFlipTransition(false);
      setAnimating(false);
    },
    [onPlay, onSkip],
  );

  const trigger = useCallback(
    async (direction: Decision) => {
      if (locked || !current || exiting) return;
      if (direction === "play" && !canPlay) {
        onBlockedPlay?.();
        snapBack();
        return;
      }
      await animateOut(direction, current);
    },
    [animateOut, canPlay, current, exiting, locked, onBlockedPlay, snapBack],
  );

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) {
        return;
      }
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
    if (locked || !current || exiting) return;
    if ((event.target as HTMLElement).closest("a,button")) return;
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    startRef.current = { x: event.clientX, y: event.clientY };
    lastMoveRef.current = { x: event.clientX, t: performance.now() };
    velocityRef.current = 0;
    setDragging(true);
  }

  function onPointerMove(event: React.PointerEvent) {
    if (!startRef.current || !dragging) return;
    event.preventDefault();
    const now = performance.now();
    const last = lastMoveRef.current;
    if (last) {
      const dt = Math.max(1, now - last.t);
      velocityRef.current = (event.clientX - last.x) / dt;
    }
    lastMoveRef.current = { x: event.clientX, t: now };
    queueOffset({
      x: event.clientX - startRef.current.x,
      y: (event.clientY - startRef.current.y) * 0.18,
    });
  }

  function onPointerUp() {
    if (!startRef.current) return;
    const { x } = offsetRef.current;
    const velocity = velocityRef.current;
    startRef.current = null;
    lastMoveRef.current = null;
    setDragging(false);

    const goPlay = x > DISTANCE_THRESHOLD || velocity > VELOCITY_THRESHOLD;
    const goSkip = x < -DISTANCE_THRESHOLD || velocity < -VELOCITY_THRESHOLD;

    if (goPlay) void trigger("play");
    else if (goSkip) void trigger("skip");
    else snapBack();
  }

  const rotation = offset.x / 34;
  const skipOpacity = Math.min(1, Math.max(0, -offset.x / DISTANCE_THRESHOLD));
  const playOpacity = Math.min(1, Math.max(0, offset.x / DISTANCE_THRESHOLD));
  const revealing = flipTransition && topFlipY === 0;

  if (done) {
    return (
      <div className="people-stage people-stage-wide">
        <div className="people-stage-board">
          <div className="people-deck-empty">
            <h3>No more players nearby</h3>
            <p>Check back soon, or refresh to see if anyone new showed up.</p>
            <button type="button" className="btn btn-primary" onClick={onRefresh}>
              Refresh
            </button>
          </div>
        </div>
      </div>
    );
  }

  const detailPlayer = current;
  const name = detailPlayer.displayName || "Player";
  const location = [detailPlayer.city, detailPlayer.distance != null ? `${detailPlayer.distance} km` : null]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="people-stage people-stage-wide">
      <div className="people-stage-board">
        <div
          className="people-deck"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          {[...stackPlayers].reverse().map((player, reverseIndex) => {
            const stackIndex = stackPlayers.length - 1 - reverseIndex;
            const isTop = stackIndex === 0;
            const isNext = stackIndex === 1;
            const visualDepth = isTop ? 0 : stackIndex;

            // Top card: face-up while interacting; face-down→up only after prior card left.
            // Cards behind always show the back until they become top.
            let flipY = 180;
            if (isTop) flipY = exiting ? 0 : topFlipY;
            else flipY = 180;

              const rise = isTop && (revealing || topFlipY === 0) && !exiting ? 1 : 0;
            // Keep stacked cards inside the deck column (no sideways bleed into detail)
            const depthScale = 1 - visualDepth * 0.04;
            const depthY = visualDepth * 10;
            const depthX = 0;

            const slotTransform = isTop
              ? exiting || dragging || offset.x !== 0 || offset.y !== 0
                ? `translate3d(${offset.x}px, ${offset.y}px, 0) rotate(${rotation}deg)`
                : `translate3d(0px, 0px, 0) scale(${0.965 + rise * 0.035})`
              : `translate3d(${depthX}px, ${depthY}px, ${-visualDepth * 40}px) scale(${depthScale})`;

            return (
              <div
                key={`${player.id}-${isTop && exiting ? "exit" : "live"}`}
                className={`stack-slot${isTop ? " is-top" : ""}${isNext ? " is-next" : ""}`}
                style={{
                  zIndex: 10 - stackIndex,
                  transform: slotTransform,
                  transition: dragging && isTop ? "none" : `transform ${EXIT_MS}ms cubic-bezier(.2,.8,.2,1)`,
                }}
              >
                <div
                  className="stack-flip"
                  style={{
                    transform: `rotateY(${flipY}deg)`,
                    transition: flipTransition && isTop
                      ? `transform ${FLIP_MS}ms cubic-bezier(.22,.7,.2,1)`
                      : "none",
                  }}
                >
                  <div className="stack-face stack-face-front">
                    {isTop ? (
                      <PlayerCard
                        player={player}
                        skipOpacity={skipOpacity}
                        playOpacity={playOpacity}
                      />
                    ) : (
                      <PlayerCard player={player} />
                    )}
                  </div>
                  <div className="stack-face stack-face-back">
                    <CardBack />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <aside className="people-detail">
          <div className="people-detail-kicker">Now viewing</div>
          <div className="player-card-name people-detail-name">
            <h2>{name}</h2>
            {detailPlayer.age != null && detailPlayer.age > 0 && detailPlayer.age < 120 ? (
              <span>{detailPlayer.age}</span>
            ) : null}
          </div>
          {location ? <p className="people-detail-meta">{location}</p> : null}

          {sharedSport ? (
            <div className="people-detail-shared">
              Shared sport <strong>{sharedSport}</strong>
            </div>
          ) : (
            <div className="people-detail-shared muted">No shared sport yet</div>
          )}

          {detailPlayer.sports?.length ? (
            <div className="player-card-sports">
              {detailPlayer.sports.slice(0, 6).map((sport) => (
                <span key={sport} className="player-chip">
                  {sport}
                </span>
              ))}
            </div>
          ) : null}

          {detailPlayer.bio ? <p className="people-detail-bio">{detailPlayer.bio}</p> : null}

          <div className="player-kpis">
            <div className="player-kpi">
              <b>{kpi(detailPlayer.reliabilityScore, "pct")}</b>
              <span>Reliable</span>
            </div>
            <div className="player-kpi">
              <b>{kpi(detailPlayer.respectScore, "score")}</b>
              <span>Respect</span>
            </div>
            <div className="player-kpi">
              <b>{kpi(detailPlayer.matchesPlayed, "count")}</b>
              <span>Matches</span>
            </div>
          </div>

          <div className="people-detail-actions">
            <button
              type="button"
              className="btn btn-ghost"
              disabled={!canUndo || locked}
              onClick={() => void onUndo()}
            >
              Undo
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              disabled={locked}
              onClick={() => void trigger("skip")}
            >
              Skip
            </button>
            <Link className="btn btn-ghost" href={`/user/${detailPlayer.id}`}>
              View profile
            </Link>
            <button
              type="button"
              className="btn btn-primary"
              disabled={locked || !canPlay}
              onClick={() => void trigger("play")}
            >
              Send Play Call
            </button>
          </div>
        </aside>
      </div>

      <div className="people-actions people-actions-mobile">
        <button
          type="button"
          className="people-action undo"
          aria-label="Undo skip"
          disabled={!canUndo || locked}
          onClick={() => void onUndo()}
        >
          <span className="people-action-icon">↺</span>
          <span className="people-action-label">Undo</span>
        </button>
        <button
          type="button"
          className="people-action skip"
          aria-label="Skip"
          disabled={locked}
          onClick={() => void trigger("skip")}
        >
          <span className="people-action-icon">✕</span>
          <span className="people-action-label">Skip</span>
        </button>
        <button
          type="button"
          className="people-action play"
          aria-label="Send play call"
          disabled={locked || !canPlay}
          onClick={() => void trigger("play")}
        >
          <span className="people-action-icon">▶</span>
          <span className="people-action-label">Play Call</span>
        </button>
      </div>

      <p className="people-hint">
        {canPlay
          ? "Drag the card, or use ← Skip · → Play Call · Backspace Undo"
          : "No shared sport — open their profile to pick one, or skip"}
      </p>
    </div>
  );
}
