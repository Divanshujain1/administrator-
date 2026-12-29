"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { CityAreaPulse } from "@/lib/cityPulse";

type Props = {
  areas: CityAreaPulse[];
  activeId: string;
  onSelect: (id: string) => void;
};

export default function HomeMap({ areas, activeId, onSelect }: Props) {
  const mapEl = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<Map<string, L.Marker>>(new Map());
  const onSelectRef = useRef(onSelect);

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  const active = areas.find((area) => area.id === activeId) || areas[0] || null;

  useEffect(() => {
    if (!mapEl.current || mapRef.current) return;
    const map = L.map(mapEl.current, {
      zoomControl: false,
      scrollWheelZoom: false,
      attributionControl: true,
    }).setView([18.56, 73.81], 11);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "&copy; OpenStreetMap",
    }).addTo(map);
    mapRef.current = map;
    const timer = setTimeout(() => map.invalidateSize(), 100);
    return () => {
      clearTimeout(timer);
      map.remove();
      mapRef.current = null;
      markersRef.current.clear();
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const existing = markersRef.current;
    const nextIds = new Set(areas.map((area) => area.id));

    for (const [id, marker] of existing) {
      if (!nextIds.has(id)) {
        marker.remove();
        existing.delete(id);
      }
    }

    areas.forEach((area) => {
      let marker = existing.get(area.id);
      if (!marker) {
        const icon = L.divIcon({
          className: `pacee-map-pin${area.id === activeId ? " is-active" : ""}`,
          html: "<span></span>",
          iconSize: [16, 16],
          iconAnchor: [8, 8],
        });
        marker = L.marker([area.lat, area.lng], { icon })
          .addTo(map)
          .bindTooltip(area.label, { direction: "right", offset: [10, 0] });
        marker.on("click", () => onSelectRef.current(area.id));
        marker.on("mouseover", () => onSelectRef.current(area.id));
        existing.set(area.id, marker);
      } else {
        marker.setLatLng([area.lat, area.lng]);
        marker.setTooltipContent(area.label);
      }
    });
  }, [areas, activeId]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !active) return;
    map.panTo([active.lat, active.lng], { animate: true });
    for (const [id, marker] of markersRef.current) {
      const el = marker.getElement();
      if (!el) continue;
      el.classList.toggle("is-active", id === active.id);
    }
  }, [active]);

  const hasEvents = Boolean(active && active.events > 0);
  const hasVenues = Boolean(active && active.venues > 0);

  return (
    <div className="city-map reveal visible real-map">
      <div id="paceeMap" ref={mapEl} />
      <div className="map-card">
        <span className="small">NOW IN</span>
        <h3>{active?.label || "Pune"}</h3>
        {hasEvents ? (
          <Link className="map-card-stat" href="/events">
            {active!.events} event{active!.events === 1 ? "" : "s"}
          </Link>
        ) : null}
        {hasVenues ? (
          <Link className="map-card-stat" href="/venues">
            {active!.venues} venue{active!.venues === 1 ? "" : "s"}
          </Link>
        ) : null}
        {!hasEvents && !hasVenues ? (
          <strong>Quiet here</strong>
        ) : null}
        {active?.detail ? (
          <div className="small">{active.detail}</div>
        ) : null}
      </div>
    </div>
  );
}
