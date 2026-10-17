"use client";

import { useCallback, useEffect, useState } from "react";
import Reveal from "@/components/Reveal";
import HomeMapClient from "@/components/HomeMapClient";
import { api } from "@/lib/api";
import {
  buildCityPulse,
  type CityAreaPulse,
} from "@/lib/cityPulse";
import type { PaceeEvent } from "@/lib/events";
import { fetchVenues } from "@/lib/venues";

const POLL_MS = 45_000;

export default function CityPulse() {
  const [areas, setAreas] = useState<CityAreaPulse[]>([]);
  const [activeId, setActiveId] = useState("hinjewadi");
  const [ready, setReady] = useState(false);

  const load = useCallback(async () => {
    try {
      const [eventsData, venues] = await Promise.all([
        api<{ events?: PaceeEvent[] }>(
          `/api/v1/events?${new URLSearchParams({
            sort: "soonest",
            limit: "40",
            city: "Pune",
          }).toString()}`,
        ),
        fetchVenues({ city: "Pune" }),
      ]);
      const events = (Array.isArray(eventsData.events) ? eventsData.events : []).filter(
        (e) => e.status === "open" || e.status === "full",
      );
      const pulse = buildCityPulse(events, venues);
      setAreas(pulse);
      setActiveId((current) =>
        pulse.some((area) => area.id === current) ? current : pulse[0]?.id || "hinjewadi",
      );
    } catch {
      setAreas(buildCityPulse([], []));
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => {
      void load();
    }, POLL_MS);
    return () => window.clearInterval(timer);
  }, [load]);

  const listAreas = areas.slice(0, 4);
  const active = areas.find((area) => area.id === activeId) || areas[0] || null;

  return (
    <div className="container city-grid">
      <div>
        <Reveal className="eyebrow">Local by design</Reveal>
        <Reveal as="h2" className="section-title">
          See your city playing.
        </Reveal>
        <Reveal as="p" className="subhead">
          PACEE turns a city into a live sports map — games, people, communities, venues and
          events in one place.
        </Reveal>
        <Reveal className="city-list">
          {!ready ? (
            <div className="city-item">
              <b>Loading live activity…</b>
              <span>Updating</span>
            </div>
          ) : null}
          {ready
            ? listAreas.map((area) => (
                <button
                  key={area.id}
                  type="button"
                  className={`city-item${area.id === activeId ? " is-active" : ""}`}
                  onClick={() => setActiveId(area.id)}
                >
                  <b>{area.label}</b>
                  <span>{area.summary}</span>
                </button>
              ))
            : null}
        </Reveal>
      </div>
      <HomeMapClient
        areas={areas}
        activeId={active?.id || activeId}
        onSelect={setActiveId}
      />
    </div>
  );
}
