import { api } from "@/lib/api";

export const LOCATION_CITY_KEY = "pacee-location-city";
export const DEFAULT_CITY = "Pune";

export type GeoStatus = "idle" | "pending" | "granted" | "denied" | "unavailable" | "unsupported";

export type Coords = { lat: number; lng: number };

/** null = never chosen; "" = explicit "All cities". */
export function readStoredCity(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(LOCATION_CITY_KEY);
    if (raw === null) return null;
    return raw.trim();
  } catch {
    return null;
  }
}

export function writeStoredCity(city: string) {
  if (typeof window === "undefined") return;
  try {
    // Persist empty string so "All cities" survives refresh (vs never-set → default Pune).
    window.localStorage.setItem(LOCATION_CITY_KEY, city.trim());
  } catch {
    // ignore quota / private mode
  }
}

export async function fetchVenueCities(): Promise<string[]> {
  const data = await api<{ cities: string[] }>("/api/v1/venues/cities");
  return Array.isArray(data.cities) ? data.cities.filter(Boolean) : [];
}

export function haversineKm(a: Coords, b: Coords): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function formatDistanceKm(km: number | null | undefined): string | null {
  if (km == null || !Number.isFinite(km)) return null;
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${Math.round(km * 10) / 10} km`;
}

export function requestBrowserCoords(): Promise<{ status: GeoStatus; coords: Coords | null }> {
  if (typeof navigator === "undefined" || !navigator.geolocation) {
    return Promise.resolve({ status: "unsupported", coords: null });
  }

  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          status: "granted",
          coords: { lat: pos.coords.latitude, lng: pos.coords.longitude },
        });
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          resolve({ status: "denied", coords: null });
          return;
        }
        resolve({ status: "unavailable", coords: null });
      },
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 60_000 },
    );
  });
}
