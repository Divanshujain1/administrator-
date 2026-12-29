"use client";

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import PlayerCard from "@/components/people/PlayerCard";
import type { DiscoverPlayer } from "@/lib/people";

const DISTANCE_THRESHOLD = 80;
const VELOCITY_THRESHOLD = 0.45;
const EXIT_MS = 320;
const FLIP_MS = 820;
const STACK_DEPTH = 3;

type Decision = "skip" | "play";

function kpi(
  value: number | null | undefined,
  kind: "pct" | "score" | "count",
) {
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

  useLayoutEffect(() => {
    offsetRef.current = offset;
  }, [offset]);

  const locked = animating;
  const current = exiting ?? players[index] ?? null;
  const done = !current && !exiting;

  const stackPlayers = useMemo(() => {
    const list: DiscoverPlayer[] = [];

    if (exiting) {
      list.push(exiting);
    }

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
      if (frameRef.current) {
        window.cancelAnimationFrame(frameRef.current);
      }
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

      const x =
        direction === "play"
          ? window.innerWidth + 180
          : -(window.innerWidth + 180);

      setOffset({ x, y: offsetRef.current.y * 0.3 });

      await wait(EXIT_MS);

      if (token !== exitTokenRef.current) return;

      if (direction === "play") {
        void onPlay(player);
      } else {
        void onSkip(player);
      }

      setExiting(null);
      setOffset({ x: 0, y: 0 });
      setTopFlipY(180);
      setFlipTransition(false);

      await nextFrame();

      if (token !== exitTokenRef.current) return;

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

      if (direction === "play") {
        onPlay(current);
        return;
      }

      await animateOut(direction, current);
    },
    [
      animateOut,
      canPlay,
      current,
      exiting,
      locked,
      onPlay,
      onBlockedPlay,
      snapBack,
    ],
  );

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;

      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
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

  const target = event.target as HTMLElement;

  // Don't start a card swipe when clicking links or buttons.
  if (target.closest("a, button")) return;

  // Allow vertical scrolling inside the player profile.
  // Swiping is still available from the coloured hero area.
  if (
    window.matchMedia("(max-width: 680px)").matches &&
    target.closest(".player-card-body")
  ) {
    return;
  }

  // Capture the pointer for card swipe gestures.
  (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);

  startRef.current = {
    x: event.clientX,
    y: event.clientY,
  };

  lastMoveRef.current = {
    x: event.clientX,
    t: performance.now(),
  };

  velocityRef.current = 0;

  setDragging(true);
}

  function onPointerMove(event: React.PointerEvent<HTMLDivElement>) {
    if (!startRef.current || !dragging) return;

    event.preventDefault();

    const now = performance.now();
    const last = lastMoveRef.current;

    if (last) {
      const dt = Math.max(1, now - last.t);
      velocityRef.current = (event.clientX - last.x) / dt;
    }

    lastMoveRef.current = {
      x: event.clientX,
      t: now,
    };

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

    const goPlay =
      x > DISTANCE_THRESHOLD || velocity > VELOCITY_THRESHOLD;

    const goSkip =
      x < -DISTANCE_THRESHOLD || velocity < -VELOCITY_THRESHOLD;

    if (goPlay) {
      void trigger("play");
    } else if (goSkip) {
      void trigger("skip");
    } else {
      snapBack();
    }
  }

  const rotation = offset.x / 34;

  const skipOpacity = Math.min(
    1,
    Math.max(0, -offset.x / DISTANCE_THRESHOLD),
  );

  const playOpacity = Math.min(
    1,
    Math.max(0, offset.x / DISTANCE_THRESHOLD),
  );

  const revealing = flipTransition && topFlipY === 0;

  if (done) {
    return (
      <>
        <div className="people-stage people-stage-wide">
          <div className="people-stage-board">
            <div className="people-deck-empty">
              <h3>No more players to show</h3>

              <p>
                You’ve reached the end of this set. Load more eligible players, or choose another city above.
              </p>

              <button
                type="button"
                className="btn btn-primary"
                onClick={onRefresh}
              >
                Show more players
              </button>
            </div>
          </div>
        </div>

        <style jsx global>{`
          @media (max-width: 680px) {
            .people-stage.people-stage-wide,
            .people-stage-board {
              width: 100%;
              min-width: 0;
            }
          }
        `}</style>
      </>
    );
  }

  const detailPlayer = current;

  const location = [
    detailPlayer.city,
    detailPlayer.distance != null
      ? `${detailPlayer.distance} km`
      : null,
  ]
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

            const flipY = isTop ? (exiting ? 0 : topFlipY) : 180;

            const rise =
              isTop && (revealing || topFlipY === 0) && !exiting ? 1 : 0;

            const depthScale = 1 - visualDepth * 0.04;
            const depthY = visualDepth * 10;

            const slotTransform = isTop
              ? exiting ||
                dragging ||
                offset.x !== 0 ||
                offset.y !== 0
                ? `translate3d(${offset.x}px, ${offset.y}px, 0) rotate(${rotation}deg)`
                : `translate3d(0px, 0px, 0) scale(${0.965 + rise * 0.035})`
              : `translate3d(0px, ${depthY}px, ${-visualDepth * 40}px) scale(${depthScale})`;

            return (
              <div
                key={`${player.id}-${isTop && exiting ? "exit" : "live"}`}
                className={`stack-slot${isTop ? " is-top" : ""}${isNext ? " is-next" : ""}`}
                style={{
                  zIndex: 10 - stackIndex,
                  transform: slotTransform,
                  transition:
                    dragging && isTop
                      ? "none"
                      : `transform ${EXIT_MS}ms cubic-bezier(.2,.8,.2,1)`,
                }}
              >
                <div
                  className="stack-flip"
                  style={{
                    transform: `rotateY(${flipY}deg)`,
                    transition:
                      flipTransition && isTop
                        ? `transform ${FLIP_MS}ms cubic-bezier(.22,.7,.2,1)`
                        : "none",
                  }}
                >
                  <div className="stack-face stack-face-front">
                    <PlayerCard
                      player={player}
                      sharedSport={isTop ? sharedSport : null}
                      skipOpacity={isTop ? skipOpacity : 0}
                      playOpacity={isTop ? playOpacity : 0}
                    />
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
            <h2>{detailPlayer.displayName || "Player"}</h2>

            {detailPlayer.age != null &&
            detailPlayer.age > 0 &&
            detailPlayer.age < 120 ? (
              <span>{detailPlayer.age}</span>
            ) : null}
          </div>

          {location ? (
            <p className="people-detail-meta">{location}</p>
          ) : null}

          {sharedSport ? (
            <div className="people-detail-shared">
              Shared sport <strong>{sharedSport}</strong>
            </div>
          ) : (
            <div className="people-detail-shared muted">
              No shared sport yet
            </div>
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

          {detailPlayer.bio ? (
            <p className="people-detail-bio">{detailPlayer.bio}</p>
          ) : null}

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
              title="Undo the latest skip in this set. Loading more players ends this undo window."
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

            <Link
              className="btn btn-ghost"
              href={`/user/${detailPlayer.id}`}
            >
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
          aria-label="Undo"
          title="Undo the latest skip in this set. Loading more players ends this undo window."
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
          aria-label="Send Play Call"
          disabled={locked || !canPlay}
          onClick={() => void trigger("play")}
        >
          <span className="people-action-icon">▶</span>
          <span className="people-action-label">Play Call</span>
        </button>
      </div>

      <p className="people-hint">
        {canPlay
          ? "Drag to skip or open a Play Call. Undo the latest skip before loading another set."
          : "No shared sport — open their profile to pick one, or skip. Undo is available until you load another set."}
      </p>

      <style jsx global>{`
        @media (max-width: 680px) {
          .people-stage.people-stage-wide {
            display: flex;
            flex-direction: column;
            gap: 12px;
            width: 100%;
            min-width: 0;
            margin: 0;
          }

          .people-stage-board {
            display: block;
            width: 100%;
            min-width: 0;
          }

          .people-deck {
            position: relative;
            width: min(100%, 420px);
            height: clamp(270px, calc(100dvh - 420px), 470px);
            min-height: 270px;
            max-height: 470px;
            margin: 0 auto;
            perspective: 1200px;
            touch-action: pan-y;
          }

          .people-deck .stack-slot {
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            box-sizing: border-box;
            transform-origin: center center;
          }

          .people-deck .stack-flip,
          .people-deck .stack-face {
            width: 100%;
            height: 100%;
          }

          .people-deck .stack-flip {
            position: relative;
            transform-style: preserve-3d;
          }

          .people-deck .stack-face {
            position: absolute;
            inset: 0;
            overflow: hidden;
            border: 1px solid rgba(25, 25, 25, 0.08);
            border-radius: 22px;
            background: #fff;
            backface-visibility: hidden;
            -webkit-backface-visibility: hidden;
          }

          .people-deck .stack-face-back {
            transform: rotateY(180deg);
          }



         .people-deck .player-card {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow: hidden;
}

.people-deck .player-card-hero {
  flex: 0 0 42%;
  min-height: 115px;
  max-height: 42%;
  overflow: hidden;
}

.people-deck .player-card-body {
  flex: 1 1 0;
  height: 0;
  min-height: 0;
  max-height: none;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior-y: contain;
  -webkit-overflow-scrolling: touch;
  touch-action: pan-y;
  scrollbar-width: thin;
  padding: 13px 15px 20px;
  background: #fff;
  color: #171717;
}

.people-deck .player-card-body > * {
  max-width: 100%;
  overflow-wrap: anywhere;
}

          .people-deck .player-card-mobile-kicker {
            display: block;
            margin: 0 0 6px;
            color: #8b857d;
            font-size: 9px;
            font-weight: 750;
            letter-spacing: 0.13em;
            line-height: 1.2;
            text-transform: uppercase;
          }

          .people-deck .player-card-name {
            display: flex;
            align-items: baseline;
            flex-wrap: wrap;
            gap: 7px;
            min-width: 0;
            margin: 0;
          }

          .people-deck .player-card-name h3 {
            min-width: 0;
            margin: 0;
            color: #171717;
            font-size: clamp(16px, 4.5vw, 19px);
            font-weight: 750;
            line-height: 1.25;
            letter-spacing: -0.55px;
            overflow-wrap: anywhere;
          }

          .people-deck .player-card-name > span {
            color: #77736c;
            font-size: 12px;
            line-height: 1.2;
          }

          .people-deck .player-card-meta {
            margin-top: 5px;
            color: #77736c;
            font-size: 11px;
            line-height: 1.4;
            overflow-wrap: anywhere;
          }

          .people-deck .player-card-mobile-shared {
            display: inline-flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 5px;
            max-width: 100%;
            margin-top: 9px;
            padding: 7px 10px;
            border-radius: 9px;
            background: #fff2e8;
            color: #4b4038;
            font-size: 11px;
            line-height: 1.35;
          }

          .people-deck .player-card-mobile-shared strong {
            color: #e9430a;
            font-weight: 750;
          }

          .people-deck .player-card-sports {
            display: flex;
            flex-wrap: wrap;
            gap: 6px;
            margin-top: 10px;
          }

          .people-deck .player-chip {
            display: inline-flex;
            align-items: center;
            min-height: 25px;
            max-width: 100%;
            padding: 5px 9px;
            border: 1px solid #e8e4dd;
            border-radius: 999px;
            background: #f8f7f4;
            color: #292929;
            font-size: 10px;
            line-height: 1.1;
            white-space: normal;
            overflow-wrap: anywhere;
          }

          .people-deck .player-card-bio {
            margin: 10px 0 0;
            color: #66615b;
            font-size: 11px;
            line-height: 1.5;
            overflow-wrap: anywhere;
          }

          .people-deck .player-kpis {
            display: grid;
            grid-template-columns: repeat(3, minmax(0, 1fr));
            gap: 7px;
            margin-top: 12px;
          }

          .people-deck .player-kpi {
            min-width: 0;
            padding: 9px 5px;
            border-radius: 11px;
            background: #f5f4f0;
            text-align: center;
          }

          .people-deck .player-kpi b {
            display: block;
            color: #171717;
            font-size: 14px;
            font-weight: 800;
            line-height: 1.2;
          }

          .people-deck .player-kpi span {
            display: block;
            margin-top: 4px;
            color: #77736c;
            font-size: 9px;
            line-height: 1.2;
          }

          .people-deck .player-card-link {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            min-height: 36px;
            margin-top: 11px;
            padding: 0 14px;
            border: 1px solid #e7e3dc;
            border-radius: 999px;
            background: #fff;
            color: #222;
            font-size: 11px;
            font-weight: 750;
            text-decoration: none;
          }

          .people-deck .player-card-link:focus-visible {
            outline: 2px solid #fa4402;
            outline-offset: 3px;
          }

          .people-detail {
            display: none !important;
          }

          .people-actions.people-actions-mobile {
            position: relative;
            z-index: 20;
            display: grid;
            grid-template-columns: 52px 56px minmax(0, 1fr);
            align-items: center;
            gap: 9px;
            width: min(100%, 420px);
            margin: 0 auto;
            padding: 0 0 max(4px, env(safe-area-inset-bottom));
            background: transparent;
          }

          .people-action {
            display: flex;
            align-items: center;
            justify-content: center;
            flex-direction: column;
            gap: 3px;
            min-width: 0;
            min-height: 52px;
            padding: 5px;
            border: 1px solid #e5e1da;
            border-radius: 15px;
            background: #fff;
            color: #171717;
            cursor: pointer;
            -webkit-tap-highlight-color: transparent;
          }

          .people-action:disabled {
            opacity: 0.45;
            cursor: not-allowed;
          }

          .people-action-icon {
            font-size: 19px;
            line-height: 1;
          }

          .people-action-label {
            font-size: 9px;
            font-weight: 650;
            line-height: 1.2;
          }

          .people-action.play {
            display: flex;
            flex-direction: row;
            gap: 8px;
            width: 100%;
            min-height: 54px;
            border: 0;
            border-radius: 999px;
            background: #fa4402;
            color: #fff;
          }

          .people-action.play .people-action-icon {
            font-size: 15px;
          }

          .people-action.play .people-action-label {
            font-size: 13px;
            font-weight: 800;
          }

          .people-hint {
            display: none;
          }
        }

        @media (max-width: 380px) {
          .people-deck {
            height: clamp(260px, calc(100dvh - 405px), 420px);
            min-height: 260px;
          }

          .people-deck .player-card-body {
            padding: 11px 12px 14px;
          }

          .people-deck .player-card-mobile-shared {
            margin-top: 8px;
            padding: 6px 8px;
          }

          .people-deck .player-card-sports {
            gap: 5px;
            margin-top: 8px;
          }

          .people-deck .player-chip {
            min-height: 23px;
            padding: 4px 7px;
            font-size: 9px;
          }

          .people-actions.people-actions-mobile {
            grid-template-columns: 48px 52px minmax(0, 1fr);
            gap: 7px;
          }
        }

        @media (max-height: 720px) and (max-width: 680px) {
          .people-stage.people-stage-wide {
            gap: 8px;
          }

          .people-deck {
            height: clamp(250px, calc(100dvh - 390px), 350px);
            min-height: 250px;
          }

          .people-deck .player-card-hero {
            min-height: 95px;
          }

          .people-deck .player-card-body {
            padding-top: 10px;
            padding-bottom: 12px;
          }

          .people-actions.people-actions-mobile {
            margin-top: 0;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .people-deck .stack-slot,
          .people-deck .stack-flip {
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>
    </div>
  );
}
