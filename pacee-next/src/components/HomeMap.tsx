"use client";

import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

const spots = [
  { label: "Hinjewadi", games: "14 games", players: "116 players", lat: 18.5913, lng: 73.7389 },
  { label: "Baner", games: "9 games", players: "88 players", lat: 18.559, lng: 73.7868 },
  { label: "Wakad", games: "11 games", players: "82 players", lat: 18.598, lng: 73.764 },
  { label: "Kothrud", games: "7 games", players: "69 players", lat: 18.5074, lng: 73.8077 },
  { label: "Viman Nagar", games: "6 games", players: "74 players", lat: 18.5679, lng: 73.9143 },
];

export default function HomeMap() {
  const mapEl = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(spots[0]);

  useEffect(() => {
    if (!mapEl.current) return;
    const map = L.map(mapEl.current, {
      zoomControl: false,
      scrollWheelZoom: false,
      attributionControl: true,
    }).setView([18.56, 73.81], 11);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "&copy; OpenStreetMap",
    }).addTo(map);
    const icon = L.divIcon({
      className: "pacee-map-pin",
      html: "<span></span>",
      iconSize: [16, 16],
      iconAnchor: [8, 8],
    });
    spots.forEach((spot) => {
      const marker = L.marker([spot.lat, spot.lng], { icon })
        .addTo(map)
        .bindTooltip(spot.label, { direction: "right", offset: [10, 0] });
      const select = () => setActive(spot);
      marker.on("click", select);
      marker.on("mouseover", select);
    });
    const timer = setTimeout(() => map.invalidateSize(), 100);
    return () => {
      clearTimeout(timer);
      map.remove();
    };
  }, []);

  return (
    <div className="city-map reveal visible real-map">
      <span className="demo-badge map-demo-badge">DEMO DATA</span>
      <div id="paceeMap" ref={mapEl} />
      <div className="map-card">
        <span className="small">NOW IN</span>
        <h3 style={{ fontSize: 24, margin: "4px 0" }}>{active.label}</h3>
        <strong>{active.games}</strong>
        <div className="small">{active.players}</div>
      </div>
    </div>
  );
}
