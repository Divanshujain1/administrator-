"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useAuthOptional } from "@/components/AuthProvider";
import {
  DEFAULT_CITY,
  fetchVenueCities,
  readStoredCity,
  requestBrowserCoords,
  writeStoredCity,
  type Coords,
  type GeoStatus,
} from "@/lib/location";

type LocationContextValue = {
  city: string;
  setCity: (city: string) => void;
  clearCity: () => void;
  coords: Coords | null;
  clearCoords: () => void;
  geoStatus: GeoStatus;
  geoMessage: string;
  requestLocation: () => Promise<void>;
  cities: string[];
  citiesLoading: boolean;
  citiesError: string;
  reloadCities: () => Promise<void>;
};

const LocationContext = createContext<LocationContextValue | null>(null);

const ADDITIONAL_CITIES = [
  "Mumbai",
  "Thane",
];

function mergeCities(cities: string[]): string[] {
  const uniqueCities = new Map<string, string>();

  for (const name of [...cities, ...ADDITIONAL_CITIES]) {
    if (typeof name !== "string") continue;

    const trimmed = name.trim();
    if (!trimmed) continue;

    const key = trimmed.toLocaleLowerCase();
    if (!uniqueCities.has(key)) {
      uniqueCities.set(key, trimmed);
    }
  }

  return Array.from(uniqueCities.values()).sort((a, b) =>
    a.localeCompare(b),
  );
}

function geoCopy(status: GeoStatus): string {
  switch (status) {
    case "pending":
      return "Getting your location…";
    case "granted":
      return "Nearby mode is on. Your city preference is unchanged.";
    case "denied":
      return "Location permission denied. You can still pick a city.";
    case "unavailable":
      return "Location unavailable right now. Try again or pick a city.";
    case "unsupported":
      return "This browser doesn’t support location. Pick a city instead.";
    default:
      return "";
  }
}

export function LocationProvider({ children }: { children: ReactNode }) {
  const auth = useAuthOptional();

  // Keep the initial server and client render consistent to avoid hydration mismatch.
  // Stored or profile city preferences are applied after mounting.
  const [city, setCityState] = useState(DEFAULT_CITY);
  const [coords, setCoords] = useState<Coords | null>(null);
  const [geoStatus, setGeoStatus] = useState<GeoStatus>("idle");
  const [cities, setCities] = useState<string[]>(mergeCities([DEFAULT_CITY]));
  const [citiesLoading, setCitiesLoading] = useState(true);
  const [citiesError, setCitiesError] = useState("");

  useEffect(() => {
    const stored = readStoredCity();
    // null = first visit (keep default / profile). "" = user cleared to All cities.
    if (stored !== null) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- Apply the persisted preference after mount to preserve SSR hydration consistency.
      setCityState(stored);
      return;
    }

    const profileCity = auth?.profile?.city?.trim();

    if (profileCity) {
      setCityState(profileCity);
    }
  }, [auth?.profile?.city]);

  const reloadCities = useCallback(async () => {
    setCitiesLoading(true);
    setCitiesError("");

    try {
      const list = await fetchVenueCities();

      // Keep backend-provided cities and append the requested options.
      // Duplicate names are removed without changing the backend API.
      setCities(mergeCities(list));
    } catch (err) {
      // The dropdown remains usable if the cities endpoint is unavailable.
      setCities(mergeCities([DEFAULT_CITY]));
      setCitiesError(
        err instanceof Error ? err.message : "Could not load cities.",
      );
    } finally {
      setCitiesLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Start the asynchronous city fetch when the provider mounts.
    void reloadCities();
  }, [reloadCities]);

  const setCity = useCallback((next: string) => {
    // Empty string is intentional "All cities" (do not fall back to DEFAULT_CITY).
    const trimmed = next.trim();
    setCityState(trimmed);
    writeStoredCity(trimmed);

    // Manual city selection and browser GPS remain independent.
  }, []);

  const clearCity = useCallback(() => {
    setCityState("");
    writeStoredCity("");
  }, []);

  const clearCoords = useCallback(() => {
    setCoords(null);
    setGeoStatus("idle");
  }, []);

  const requestLocation = useCallback(async () => {
    setGeoStatus("pending");

    try {
      const result = await requestBrowserCoords();
      setGeoStatus(result.status);
      setCoords(result.coords);
    } catch {
      setGeoStatus("unavailable");
      setCoords(null);
    }

    // GPS never overwrites the user's manually selected city.
  }, []);

  const value = useMemo<LocationContextValue>(
    () => ({
      city,
      setCity,
      clearCity,
      coords,
      clearCoords,
      geoStatus,
      geoMessage: geoCopy(geoStatus),
      requestLocation,
      cities,
      citiesLoading,
      citiesError,
      reloadCities,
    }),
    [
      city,
      setCity,
      clearCity,
      coords,
      clearCoords,
      geoStatus,
      requestLocation,
      cities,
      citiesLoading,
      citiesError,
      reloadCities,
    ],
  );

  return (
    <LocationContext.Provider value={value}>
      {children}
    </LocationContext.Provider>
  );
}

export function useLocationPreference() {
  const ctx = useContext(LocationContext);

  if (!ctx) {
    throw new Error(
      "useLocationPreference must be used within LocationProvider",
    );
  }

  return ctx;
}

export function useLocationPreferenceOptional() {
  return useContext(LocationContext);
}