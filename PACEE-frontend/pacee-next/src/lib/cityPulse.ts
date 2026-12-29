import type { PaceeEvent } from "@/lib/events";
import type { Venue } from "@/lib/venues";

export type CityArea = {
  id: string;
  label: string;
  lat: number;
  lng: number;
  keywords: string[];
};

export type CityAreaPulse = CityArea & {
  events: number;
  venues: number;
  players: number;
  summary: string;
  detail: string;
};

export const PUNE_AREAS: CityArea[] = [
  {
    id: "hinjewadi",
    label: "Hinjewadi",
    lat: 18.5913,
    lng: 73.7389,
    keywords: ["hinjewadi"],
  },
  {
    id: "baner",
    label: "Baner",
    lat: 18.559,
    lng: 73.7868,
    keywords: ["baner"],
  },
  {
    id: "wakad",
    label: "Wakad",
    lat: 18.598,
    lng: 73.764,
    keywords: ["wakad"],
  },
  {
    id: "kothrud",
    label: "Kothrud",
    lat: 18.5074,
    lng: 73.8077,
    keywords: ["kothrud"],
  },
  {
    id: "viman-nagar",
    label: "Viman Nagar",
    lat: 18.5679,
    lng: 73.9143,
    keywords: ["viman nagar", "vimannagar"],
  },
];

function haystack(...parts: Array<string | null | undefined>): string {
  return parts.filter(Boolean).join(" ").toLowerCase();
}

function matchesArea(text: string, area: CityArea): boolean {
  return area.keywords.some((keyword) => text.includes(keyword));
}

function formatSummary(events: number, venues: number, players: number): string {
  const bits: string[] = [];
  if (events > 0) bits.push(`${events} event${events === 1 ? "" : "s"}`);
  if (venues > 0) bits.push(`${venues} venue${venues === 1 ? "" : "s"}`);
  if (bits.length === 0) return "No open activity yet";
  if (players > 0 && events > 0 && venues === 0) {
    return `${bits[0]} · ${players} signed up`;
  }
  return bits.join(" · ");
}

function formatDetail(players: number): string {
  if (players > 0) return `${players} player${players === 1 ? "" : "s"} signed up`;
  return "";
}

export function buildCityPulse(
  events: PaceeEvent[],
  venues: Venue[],
): CityAreaPulse[] {
  return PUNE_AREAS.map((area) => {
    const areaEvents = events.filter((event) =>
      matchesArea(haystack(event.venue, event.city, event.title), area),
    );
    const areaVenues = venues.filter((venue) =>
      matchesArea(haystack(venue.name, venue.address, venue.city), area),
    );
    const players = areaEvents.reduce(
      (sum, event) => sum + (event.registeredCount || 0),
      0,
    );
    const eventCount = areaEvents.length;
    const venueCount = areaVenues.length;
    return {
      ...area,
      events: eventCount,
      venues: venueCount,
      players,
      summary: formatSummary(eventCount, venueCount, players),
      detail: formatDetail(players),
    };
  });
}
