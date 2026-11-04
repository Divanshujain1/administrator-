"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Reveal from "@/components/Reveal";
import HomeMapClient from "@/components/HomeMapClient";
import {
  buildCityPulse,
  type CityAreaPulse,
} from "@/lib/cityPulse";
import { fetchHomeEvents, fetchHomeVenues } from "@/lib/homeListings";

const POLL_MS = 45_000;

export default function CityPulse() {
  const [areas, setAreas] = useState<CityAreaPulse[]>([]);
  const [activeId, setActiveId] = useState("hinjewadi");
  const [ready, setReady] = useState(false);
  const [nearViewport, setNearViewport] = useState(false);
  const sectionRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    try {
      const [events, venues] = await Promise.all([
        fetchHomeEvents("Pune", 40),
        fetchHomeVenues("Pune"),
      ]);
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
    const section = sectionRef.current;
    if (!section) return;

    if (typeof IntersectionObserver === "undefined") {
      let active = true;
      queueMicrotask(() => {
        if (active) setNearViewport(true);
      });
      return () => {
        active = false;
      };
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setNearViewport(true);
        observer.disconnect();
      },
      { rootMargin: "400px 0px" },
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!nearViewport) return;
    let active = true;
    queueMicrotask(() => {
      if (active) void load();
    });
    const timer = window.setInterval(() => {
      void load();
    }, POLL_MS);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [load, nearViewport]);

  const listAreas = areas.slice(0, 4);
  const active = areas.find((area) => area.id === activeId) || areas[0] || null;

  return (
    <div ref={sectionRef} className="container city-grid">
      <div>
        <Reveal
          className="landing-badge-row"
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            flexWrap: "wrap",
            marginBottom: 18,
          }}
        >
          <span className="eyebrow">Local by design</span>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "9px 16px",
              borderRadius: 999,
              background: "#fff0cc",
              border: "1px solid #e8bd68",
              color: "#805000",
              fontSize: 12,
              fontWeight: 900,
              letterSpacing: "0.09em",
              textTransform: "uppercase",
              boxShadow: "0 4px 14px rgba(138, 87, 0, 0.16)",
            }}
          >
            <span
              aria-hidden="true"
              style={{
                width: 9,
                height: 9,
                borderRadius: "50%",
                background: "#d89520",
                boxShadow: "0 0 0 3px rgba(216, 149, 32, 0.18)",
              }}
            />
            Coming Soon
          </span>
        </Reveal>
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
