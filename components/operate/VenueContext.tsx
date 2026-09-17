"use client";

import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type VenueId = "arena-45" | "pacee-sports-pune" | "urban-play-mumbai";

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
    id: "pacee-sports-pune",
    name: "PACEE Sports Arena",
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
};

const VenueContext = createContext<VenueContextValue | null>(null);

export function VenueProvider({ children }: { children: ReactNode }) {
  const [selectedVenueId, setSelectedVenueId] = useState<VenueId>(DEFAULT_VENUE_ID);

  const value = useMemo<VenueContextValue>(() => {
    const selectedVenue =
      OPERATE_VENUES.find((v) => v.id === selectedVenueId) ?? OPERATE_VENUES[0];

    return {
      venues: OPERATE_VENUES,
      selectedVenueId: selectedVenue.id,
      selectedVenue,
      setSelectedVenueId,
    };
  }, [selectedVenueId]);

  return <VenueContext.Provider value={value}>{children}</VenueContext.Provider>;
}

export function useVenue() {
  const ctx = useContext(VenueContext);
  if (!ctx) {
    throw new Error("useVenue must be used within VenueProvider");
  }
  return ctx;
}
