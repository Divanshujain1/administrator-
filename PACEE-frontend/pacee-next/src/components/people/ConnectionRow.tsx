"use client";

import Link from "next/link";
import { avatarGradient, initialsFromName } from "@/lib/people";
import type { Connection } from "@/lib/profile";

export default function ConnectionRow({ connection }: { connection: Connection }) {
  const { partner } = connection;
  const name = partner.displayName || "Player";
  const meta = [partner.city, (partner.sports || []).slice(0, 3).join(", ")].filter(Boolean).join(" · ");

  return (
    <Link className="connection-row" href={`/user/${partner.id}`}>
      <div className="connection-avatar" style={{ background: avatarGradient(partner.id) }}>
        {initialsFromName(name)}
      </div>
      <div className="connection-copy">
        <h3>{name}</h3>
        <p>{meta || "Connected on PACEE"}</p>
      </div>
      <span className="connection-soon">Open</span>
    </Link>
  );
}
