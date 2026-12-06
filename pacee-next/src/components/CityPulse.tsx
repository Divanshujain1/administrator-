"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Reveal from "@/components/Reveal";
import HomeMapClient from "@/components/HomeMapClient";
import {
  buildCityPulse,
  type CityAreaPulse,
} from "@/lib/cityPulse";
import { fetchHomeEvents, fetchHomeVenues } from "@/lib/homeListings";
import { useLocationPreference } from "@/components/LocationProvider";

const POLL_MS = 45_000;

export default function CityPulse() {
  const { city } = useLocationPreference();
  const [areas, setAreas] = useState<CityAreaPulse[]>([]);
  const [activeId, setActiveId] = useState("");
  const [ready, setReady] = useState(false);
  const [nearViewport, setNearViewport] = useState(false);
  const sectionRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    try {
      const [events, venues] = await Promise.all([
        fetchHomeEvents("Pune", 40),
        fetchHomeVenues("Pune"),
      ]);
      const pulse = buildCityPulse(events, venues).filter(
        (area) => area.events > 0 || area.venues > 0,
      );
      setAreas(pulse);
      setActiveId((current) =>
        pulse.some((area) => area.id === current) ? current : pulse[0]?.id || "",
      );
    } catch {
      setAreas([]);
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
    if (!nearViewport || city.toLowerCase() !== "pune") return;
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
  }, [city, load, nearViewport]);

  const listAreas = areas.slice(0, 4);
  const active = areas.find((area) => area.id === activeId) || areas[0] || null;

  if (city.toLowerCase() !== "pune") return null;

  return (
    <section className="section">
    <div ref={sectionRef} className="container city-grid">
      <div>
        <Reveal className="eyebrow">Local by design</Reveal>
        <Reveal as="h2" className="section-title">
          See your city playing.
        </Reveal>
        <Reveal as="p" className="subhead">
          Explore upcoming events and listed venues across Pune. Map activity is based on live listings.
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
          {ready && listAreas.length === 0 ? (
            <div className="city-item"><b>No mapped activity in Pune yet.</b></div>
          ) : null}
        </Reveal>
      </div>
      {areas.length > 0 ? <HomeMapClient
        areas={areas}
        activeId={active?.id || activeId}
        onSelect={setActiveId}
      /> : null}
    </div>
    </section>
  );
}
