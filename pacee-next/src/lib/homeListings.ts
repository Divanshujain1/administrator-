import { api } from "@/lib/api";
import { createInFlightRequestCache } from "@/lib/inFlightRequestCache";
import type { PaceeEvent } from "@/lib/events";
import { fetchVenues, type Venue } from "@/lib/venues";

const requestInFlight = createInFlightRequestCache();

export function fetchHomeEvents(city = "Pune", limit = 8): Promise<PaceeEvent[]> {
  const normalizedCity = city.trim();
  const key = `events:${normalizedCity}:${limit}`;
  return requestInFlight(key, async () => {
    const params = new URLSearchParams({ sort: "soonest", limit: String(limit), city: normalizedCity });
    const data = await api<{ events?: PaceeEvent[] }>(`/api/v1/events?${params.toString()}`);
    return (Array.isArray(data.events) ? data.events : []).filter(
      (event) => event.status === "open" || event.status === "full",
    );
  });
}

export function fetchHomeVenues(city = "Pune"): Promise<Venue[]> {
  const normalizedCity = city.trim();
  return requestInFlight(`venues:${normalizedCity}`, () =>
    fetchVenues({ city: normalizedCity }),
  );
}
