"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { PaceeEvent } from "@/lib/events";
import { useLocationPreference } from "@/components/LocationProvider";

type EventsResponse = {
  events?: PaceeEvent[];
};

function initialFrom(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return "?";
  return trimmed.charAt(0).toUpperCase();
}

export default function HeroNote() {
  const { city } = useLocationPreference();
  const [initials, setInitials] = useState<string[]>([]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const params = new URLSearchParams({ sort: "soonest", limit: "12" });
        if (city) params.set("city", city);
        const data = await api<EventsResponse>(`/api/v1/events?${params.toString()}`);
        if (cancelled) return;
        const list = (Array.isArray(data.events) ? data.events : []).filter(
          (e) => e.status === "open" || e.status === "full",
        );

        const seen = new Set<string>();
        const letters: string[] = [];
        for (const event of list) {
          const name = event.organizer || event.title;
          if (!name || seen.has(name)) continue;
          seen.add(name);
          letters.push(initialFrom(name));
          if (letters.length >= 3) break;
        }
        setInitials(letters);
      } catch {
        if (!cancelled) setInitials([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [city]);

  const dots = [...(initials.length > 0 ? initials : ["", "", ""])];
  while (dots.length < 3) dots.push("");

  return (
    <div className="hero-note">
      <div className="dots" aria-hidden="true">
        {dots.slice(0, 3).map((letter, index) => (
          <i key={`${letter}-${index}`} className={`dot${letter ? " has-initial" : ""}`}>
            {letter || null}
          </i>
        ))}
      </div>
      <span>Built for people who want to keep playing</span>
    </div>
  );
}
