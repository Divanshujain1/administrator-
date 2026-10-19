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

export type VenueDetail = {
  name: string;
  images: string[];
  address: string;
  city: string;
  description: string | null;
  openTime: string;
  closeTime: string;
  venueType: string | null;
  totalFeedback: number;
  averageFeedback: number;
  price: number | null;
  sports: Array<{ id: number; name: string }>;
  pricing: Array<{ startTime: string; endTime: string; price: number }>;
  amenities: string[];
};

export type VenueSlot = {
  startTime: string;
  endTime: string;
  available: boolean;
  price: number | null;
};

export type VenueBookingSelection = {
  venueId: string;
  venueName: string;
  sportId: number;
  sportName: string;
  bookingDate: string;
  startTime: string;
  endTime: string;
  price: number | null;
};

export type VenuePriceRange = "budget" | "mid" | "premium";
export type VenueTypeFilter = "indoor" | "outdoor";

export const VENUE_BOOKING_SELECTION_KEY = "pacee-venue-booking-selection";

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
  search?: string;
  priceRange?: VenuePriceRange;
  minRating?: number;
  venueType?: VenueTypeFilter;
};

export async function fetchVenues(params: VenueListParams = {}): Promise<Venue[]> {
  const query = new URLSearchParams();
  if (params.city?.trim()) query.set("city", params.city.trim());
  if (params.sport?.trim()) query.set("sport", params.sport.trim());
  if (params.search?.trim()) query.set("search", params.search.trim());
  if (params.priceRange) query.set("priceRange", params.priceRange);
  if (params.minRating != null) query.set("minRating", String(params.minRating));
  if (params.venueType) query.set("venueType", params.venueType);
  if (params.lat != null && params.lng != null) {
    query.set("lat", String(params.lat));
    query.set("lng", String(params.lng));
    if (params.radius != null && params.radius > 0) {
      query.set("radius", String(params.radius));
    }
  }
  const qs = query.toString();
  const data = await api<unknown>(`/api/v1/venues${qs ? `?${qs}` : ""}`);
  if (!isRecord(data) || !Array.isArray(data.venues)) {
    throw new Error("Venue listing returned an unexpected response.");
  }

  return data.venues.map((value) => {
    if (
      !isRecord(value) ||
      !isVenueId(value.id) ||
      typeof value.name !== "string" ||
      (value.address != null && typeof value.address !== "string") ||
      typeof value.city !== "string" ||
      (value.sport != null && typeof value.sport !== "string") ||
      (value.images != null && (!Array.isArray(value.images) || !value.images.every((image) => typeof image === "string"))) ||
      (value.venueType != null && typeof value.venueType !== "string") ||
      (value.amenities != null && (!Array.isArray(value.amenities) || !value.amenities.every((amenity) => typeof amenity === "string"))) ||
      !isNullableFiniteNumber(value.distance) ||
      !isNullableFiniteNumber(value.rating) ||
      !isNullableFiniteNumber(value.availableSlots) ||
      !isNullableFiniteNumber(value.price)
    ) {
      throw new Error("Venue listing returned an unexpected response.");
    }

    return {
      id: value.id,
      name: value.name,
      address: typeof value.address === "string" ? value.address : "",
      city: value.city,
      ...(typeof value.sport === "string" ? { sport: value.sport } : {}),
      distance: value.distance,
      rating: value.rating,
      images: Array.isArray(value.images) ? value.images : [],
      venueType: typeof value.venueType === "string" ? value.venueType : null,
      amenities: Array.isArray(value.amenities) ? value.amenities : [],
      availableSlots: value.availableSlots,
      price: value.price,
    };
  });
}

export async function fetchVenue(venueId: string): Promise<VenueDetail> {
  if (!/^\d+$/.test(venueId) || !Number.isSafeInteger(Number(venueId)) || Number(venueId) < 1) {
    throw new Error("Invalid venue ID.");
  }

  const data = await api<unknown>(`/api/v1/venues/${encodeURIComponent(venueId)}`);
  if (!isRecord(data)) throw new Error("Venue details returned an unexpected response.");

  const validStrings = ["name", "address", "city", "openTime", "closeTime"];
  if (validStrings.some((key) => typeof data[key] !== "string")) {
    throw new Error("Venue details returned an unexpected response.");
  }
  if (
    (data.description != null && typeof data.description !== "string") ||
    (data.venueType != null && typeof data.venueType !== "string") ||
    (data.price != null && !isFiniteNumber(data.price)) ||
    !isFiniteNumber(data.totalFeedback) ||
    !isFiniteNumber(data.averageFeedback) ||
    !Array.isArray(data.images) ||
    !data.images.every((image) => typeof image === "string") ||
    !Array.isArray(data.sports) ||
    !data.sports.every(
      (sport) =>
        isRecord(sport) &&
        Number.isSafeInteger(sport.id) &&
        Number(sport.id) > 0 &&
        typeof sport.name === "string",
    ) ||
    !Array.isArray(data.pricing) ||
    !data.pricing.every(
      (row) =>
        isRecord(row) &&
        typeof row.startTime === "string" &&
        typeof row.endTime === "string" &&
        isFiniteNumber(row.price),
    ) ||
    !Array.isArray(data.amenities) ||
    !data.amenities.every((amenity) => typeof amenity === "string")
  ) {
    throw new Error("Venue details returned an unexpected response.");
  }

  return data as VenueDetail;
}

export async function fetchVenueSlots(
  venueId: string,
  sportId: number,
  date: string,
): Promise<VenueSlot[]> {
  const query = new URLSearchParams({ sport_id: String(sportId), date });
  const data = await api<unknown>(
    `/api/v1/venues/${encodeURIComponent(venueId)}/slots?${query.toString()}`,
  );
  if (
    !isRecord(data) ||
    !Array.isArray(data.slots) ||
    !data.slots.every(
      (slot) =>
        isRecord(slot) &&
        typeof slot.startTime === "string" &&
        /^\d{2}:\d{2}$/.test(slot.startTime) &&
        typeof slot.endTime === "string" &&
        /^\d{2}:\d{2}$/.test(slot.endTime) &&
        typeof slot.available === "boolean" &&
        (slot.price == null || isFiniteNumber(slot.price)) &&
        (!slot.available || isFiniteNumber(slot.price)),
    )
  ) {
    throw new Error("Venue availability returned an unexpected response.");
  }
  return data.slots as VenueSlot[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isVenueId(value: unknown): value is string | number {
  if (typeof value === "number") return Number.isSafeInteger(value) && value > 0;
  return typeof value === "string" && /^\d+$/.test(value) && Number.isSafeInteger(Number(value)) && Number(value) > 0;
}

function isNullableFiniteNumber(value: unknown): value is number | null | undefined {
  return value == null || isFiniteNumber(value);
}
