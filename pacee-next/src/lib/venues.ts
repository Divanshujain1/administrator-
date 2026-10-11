import { api } from "@/lib/api";

export type Venue = {
  id: string | number;
  name: string;
  address: string;
  city: string;
  /** Comma-separated sport names from GET /api/v1/venues */
  sport?: string;
  sports?: string[];
  distance?: number | null;
  rating?: number | null;
  images?: string[];
  venueType?: string | null;
  amenities?: string[];
  availableSlots?: number | null;
  price?: number | null;
};

export function venueSportLabel(venue: Venue): string {
  if (venue.sport?.trim()) return venue.sport.trim();
  if (Array.isArray(venue.sports) && venue.sports.length) return venue.sports.join(", ");
  return "Multi-sport";
}

export type VenueListParams = {
  city?: string;
  sport?: string;
  lat?: number;
  lng?: number;
  radius?: number;
};

export async function fetchVenues(params: VenueListParams = {}): Promise<Venue[]> {
  const query = new URLSearchParams();
  if (params.city?.trim()) query.set("city", params.city.trim());
  if (params.sport?.trim()) query.set("sport", params.sport.trim());
  if (params.lat != null && params.lng != null) {
    query.set("lat", String(params.lat));
    query.set("lng", String(params.lng));
    if (params.radius != null && params.radius > 0) {
      query.set("radius", String(params.radius));
    }
  }
  const qs = query.toString();
  const data = await api<{ venues: Venue[] }>(`/api/v1/venues${qs ? `?${qs}` : ""}`);
  return Array.isArray(data.venues) ? data.venues : [];
}
