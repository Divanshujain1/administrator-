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
  // Start with DEFAULT_CITY on server + first client paint to avoid hydration mismatch;
  // localStorage / profile city apply after mount.
  const [city, setCityState] = useState(DEFAULT_CITY);
  const [coords, setCoords] = useState<Coords | null>(null);
  const [geoStatus, setGeoStatus] = useState<GeoStatus>("idle");
  const [cities, setCities] = useState<string[]>([DEFAULT_CITY]);
  const [citiesLoading, setCitiesLoading] = useState(true);
  const [citiesError, setCitiesError] = useState("");

  useEffect(() => {
    const stored = readStoredCity();
    // null = first visit (keep default / profile). "" = user cleared to All cities.
    if (stored !== null) {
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
      if (list.length) {
        setCities(list);
      } else {
        setCities([DEFAULT_CITY]);
        setCitiesError("No cities returned. Using Pune as fallback.");
      }
    } catch (err) {
      setCities([DEFAULT_CITY]);
      setCitiesError(err instanceof Error ? err.message : "Could not load cities.");
    } finally {
      setCitiesLoading(false);
    }
  }, []);

  useEffect(() => {
    void reloadCities();
  }, [reloadCities]);

  const setCity = useCallback((next: string) => {
    const trimmed = next.trim();
    setCityState(trimmed);
    writeStoredCity(trimmed);
    // Manual city choice does not clear GPS; they remain independent.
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
    const result = await requestBrowserCoords();
    setGeoStatus(result.status);
    setCoords(result.coords);
    // Never overwrite manual city from GPS / reverse-geocode.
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

  return <LocationContext.Provider value={value}>{children}</LocationContext.Provider>;
}

export function useLocationPreference() {
  const ctx = useContext(LocationContext);
  if (!ctx) {
    throw new Error("useLocationPreference must be used within LocationProvider");
  }
  return ctx;
}

export function useLocationPreferenceOptional() {
  return useContext(LocationContext);
}
