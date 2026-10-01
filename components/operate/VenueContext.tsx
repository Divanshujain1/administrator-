"use client";

import {
  createContext,
  useContext,
  useMemo,
  useState,
  useEffect,
  type ReactNode,
} from "react";


export type VenueId = string;

export type OperateVenue = {
  id: VenueId;
  name: string;
  location: string;
};

export const OPERATE_VENUES: OperateVenue[] = [
  {
    id: "arena-45",
    name: "Arena 45 Sports Hub",
    location: "Bengaluru",
  },
  {
    id: "apex-sports-pune",
    name: "Apex Sports Arena",
    location: "Pune",
  },
  {
    id: "urban-play-mumbai",
    name: "Urban Play Sports",
    location: "Mumbai",
  },
];

const DEFAULT_VENUE_ID: VenueId = "arena-45";

type VenueContextValue = {
  venues: OperateVenue[];
  selectedVenueId: VenueId;
  selectedVenue: OperateVenue;
  setSelectedVenueId: (id: VenueId) => void;
  setPrimaryVenue: (venue: { id: string | number; name: string; city?: string; location?: string }) => void;
};

const VenueContext = createContext<VenueContextValue | null>(null);

export function VenueProvider({ children }: { children: ReactNode }) {
  const [venuesList, setVenuesList] = useState<OperateVenue[]>(OPERATE_VENUES);
  const [selectedVenueId, setSelectedVenueId] = useState<VenueId>(DEFAULT_VENUE_ID);

  // Initialize from saved primary venue if available
  useEffect(() => {
    try {
      const stored = localStorage.getItem("venueos_primary_venue");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed?.name) {
          const customVenue: OperateVenue = {
            id: String(parsed.id || "primary-venue"),
            name: parsed.name,
            location: parsed.city || parsed.location || "Main Campus",
          };
          setVenuesList((prev) => {
            const exists = prev.some((v) => v.id === customVenue.id || v.name === customVenue.name);
            return exists ? prev : [customVenue, ...prev];
          });
          setSelectedVenueId(customVenue.id);
        }
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const setPrimaryVenue = (v: { id: string | number; name: string; city?: string; location?: string }) => {
    const venueObj: OperateVenue = {
      id: String(v.id || "primary-venue"),
      name: v.name,
      location: v.city || v.location || "Main Campus",
    };
    try {
      localStorage.setItem("venueos_primary_venue", JSON.stringify(venueObj));
    } catch {}
    setVenuesList((prev) => {
      const filtered = prev.filter((item) => item.id !== venueObj.id && item.name !== venueObj.name);
      return [venueObj, ...filtered];
    });
    setSelectedVenueId(venueObj.id);
  };

  const value = useMemo<VenueContextValue>(() => {
    const selectedVenue =
      venuesList.find((v) => v.id === selectedVenueId) ?? venuesList[0] ?? OPERATE_VENUES[0];

    return {
      venues: venuesList,
      selectedVenueId: selectedVenue.id,
      selectedVenue,
      setSelectedVenueId,
      setPrimaryVenue,
    };
  }, [selectedVenueId, venuesList]);

  return <VenueContext.Provider value={value}>{children}</VenueContext.Provider>;
}


export function useVenue() {
  const ctx = useContext(VenueContext);
  if (!ctx) {
    throw new Error("useVenue must be used within VenueProvider");
  }
  return ctx;
}
