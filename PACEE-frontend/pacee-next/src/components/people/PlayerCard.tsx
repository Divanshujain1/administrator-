"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import type { CSSProperties } from "react";
import {
  avatarGradient,
  initialsFromName,
  type DiscoverPlayer,
} from "@/lib/people";

function kpi(
  value: number | null | undefined,
  kind: "pct" | "score" | "count",
) {
  if (value == null) return "–";
  if (kind === "pct") return value > 0 ? `${value}%` : "–";
  if (kind === "score") return value > 0 ? Number(value).toFixed(1) : "–";
  return String(value);
}

export default function PlayerCard({
  player,
  dragStyle,
  skipOpacity = 0,
  playOpacity = 0,
  sharedSport = null,
}: {
  player: DiscoverPlayer;
  dragStyle?: CSSProperties;
  skipOpacity?: number;
  playOpacity?: number;
  sharedSport?: string | null;
}) {
  const [photoFailed, setPhotoFailed] = useState(false);
  const name = player.displayName || "Player";
  const otherSports = (player.sports || []).filter((sport) => sport !== sharedSport);

  const location = [
    player.city,
    player.distance != null ? `${player.distance} km` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <article className="player-card" style={dragStyle}>
      <div
        className="player-card-hero"
        style={{ background: avatarGradient(player.id) }}
      >
        {player.photoURL && !photoFailed ? (
          <Image
            src={player.photoURL}
            alt={`${name}`}
            fill
            unoptimized
            sizes="(max-width: 680px) 100vw, 420px"
            onError={() => setPhotoFailed(true)}
          />
        ) : null}
        <div className="player-initials">{initialsFromName(name)}</div>

        <div
          className="player-card-stamp skip"
          style={{ opacity: skipOpacity }}
          aria-hidden="true"
        >
          Skip
        </div>

        <div
          className="player-card-stamp play"
          style={{ opacity: playOpacity }}
          aria-hidden="true"
        >
          Play
        </div>
      </div>

      <div className="player-card-body">
        <div className="player-card-mobile-kicker">Player profile</div>

        <div className="player-card-name">
          <h3>{name}</h3>

          {player.age != null && player.age > 0 && player.age < 120 ? (
            <span>{player.age}</span>
          ) : null}
        </div>

        {location ? (
          <div className="player-card-meta">{location}</div>
        ) : null}

        {sharedSport ? (
          <div className="player-card-mobile-shared">
            <span>Shared sport</span>
            <strong>{sharedSport}</strong>
          </div>
        ) : null}

        {otherSports.length ? (
          <div className="player-card-sports">
            {otherSports.slice(0, 6).map((sport) => (
              <span key={sport} className="player-chip">
                {sport}
              </span>
            ))}
          </div>
        ) : null}

        {player.bio ? (
          <p className="player-card-bio">{player.bio}</p>
        ) : null}

        <div className="player-kpis">
          <div className="player-kpi">
            <b>{kpi(player.reliabilityScore, "pct")}</b>
            <span>Reliable</span>
          </div>

          <div className="player-kpi">
            <b>{kpi(player.respectScore, "score")}</b>
            <span>Respect</span>
          </div>

          <div className="player-kpi">
            <b>{kpi(player.matchesPlayed, "count")}</b>
            <span>Matches</span>
          </div>
        </div>

        <Link
          className="player-card-link"
          href={`/user/${player.id}`}
          onClick={(event) => event.stopPropagation()}
        >
          View full profile <span aria-hidden="true">→</span>
        </Link>
      </div>
    </article>
  );
}
