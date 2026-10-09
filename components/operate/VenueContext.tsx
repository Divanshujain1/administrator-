"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useEffect,
  type ReactNode,
} from "react";
import { useAuth } from "@/context/AuthContext";
import { getMyVenues, createFirstVenue } from "@/lib/api/auth";


export type VenueId = string;

export type VenueType = "Indoor" | "Outdoor" | "Both";

export type OperateVenue = {
  id: VenueId;
  name: string;
  location: string;
  venueType?: VenueType;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  openTime?: string;
  closeTime?: string;
  description?: string;
  sports?: string[];
  latitude?: string;
  longitude?: string;
  imageNames?: string[];
};

export type VenueDraft = {
  name: string;
  venueType: VenueType;
  description: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  latitude: string;
  longitude: string;
  openTime: string;
  closeTime: string;
  sports: string[];
  imageNames: string[];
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
const ADDED_VENUES_KEY = "venueos_added_venues";

type VenueContextValue = {
  venues: OperateVenue[];
  selectedVenueId: VenueId;
  selectedVenue: OperateVenue;
  setSelectedVenueId: (id: VenueId) => void;
  setPrimaryVenue: (venue: { id: string | number; name: string; city?: string; location?: string }) => void;
  addVenue: (draft: VenueDraft) => void;
  refreshVenues: () => Promise<void>;
};

function venueIdFromName(name: string, existing: Set<string>) {
  const base =
    name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "venue";
  let id = `${base}-${Math.random().toString(36).slice(2, 6)}`;
  while (existing.has(id)) {
    id = `${base}-${Math.random().toString(36).slice(2, 6)}`;
  }
  return id;
}

function isOperateVenue(value: unknown): value is OperateVenue {
  if (!value || typeof value !== "object") return false;
  const row = value as OperateVenue;
  return typeof row.id === "string" && typeof row.name === "string" && typeof row.location === "string";
}

function persistAddedVenues(list: OperateVenue[]) {
  const seed = new Set(OPERATE_VENUES.map((venue) => venue.id));
  const added = list.filter((venue) => !seed.has(venue.id));
  try {
    localStorage.setItem(ADDED_VENUES_KEY, JSON.stringify(added));
  } catch {
    // Ignore storage errors
  }
}

const VenueContext = createContext<VenueContextValue | null>(null);

export function VenueProvider({ children }: { children: ReactNode }) {
  const [venuesList, setVenuesList] = useState<OperateVenue[]>(OPERATE_VENUES);
  const [selectedVenueId, setSelectedVenueId] = useState<VenueId>(DEFAULT_VENUE_ID);
  const { user, getToken } = useAuth();
  const userId = user?.uid;

  const refreshVenues = useCallback(async () => {
    try {
      const token = await getToken();
      if (!token) return;
      const res = await getMyVenues(token);
      if (!res?.venues || res.venues.length === 0) return;
      const fetched: OperateVenue[] = res.venues.map((v: Record<string, unknown>) => ({
        id: String(v.id),
        name: String(v.name || "My Venue"),
        location: String(v.city || v.address || "Main Facility"),
        address: v.address as string | undefined,
        city: v.city as string | undefined,
        state: v.state as string | undefined,
        openTime: v.open_time as string | undefined,
        closeTime: v.close_time as string | undefined,
        venueType: (v.venue_type ? (String(v.venue_type).charAt(0).toUpperCase() + String(v.venue_type).slice(1).toLowerCase()) : "Both") as VenueType,
        description: v.description as string | undefined,
      }));

      setVenuesList((prev) => {
        const map = new Map<string, OperateVenue>();
        for (const v of fetched) map.set(v.id, v);
        for (const v of prev) {
          if (!map.has(v.id)) map.set(v.id, v);
        }
        return Array.from(map.values());
      });

      setSelectedVenueId((prev) => {
        if (fetched.some((v) => v.id === prev)) return prev;
        return fetched[0].id;
      });
    } catch {}
  }, [getToken]);

  // Load real venues from VenueOS Neon DB once when user signs in
  useEffect(() => {
    if (!userId) return;
    refreshVenues();
  }, [userId, refreshVenues]);

  useEffect(() => {
    if (selectedVenueId) {
      try {
        localStorage.setItem("venueos_active_venue_id", String(selectedVenueId));
      } catch {}
    }
  }, [selectedVenueId]);

  // Restore the onboarding primary venue and any venues added in the workspace.
  useEffect(() => {
    try {
      const addedRaw = localStorage.getItem(ADDED_VENUES_KEY);
      const addedParsed: unknown = addedRaw ? JSON.parse(addedRaw) : [];
      const added = Array.isArray(addedParsed) ? addedParsed.filter(isOperateVenue) : [];

      let primary: OperateVenue | null = null;
      const stored = localStorage.getItem("venueos_primary_venue");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed?.name) {
          primary = {
            id: String(parsed.id || "primary-venue"),
            name: parsed.name,
            location: parsed.city || parsed.location || "Main Campus",
          };
        }
      }

      setVenuesList((prev) => {
        const next = [...prev];
        for (const venue of added) {
          if (!next.some((item) => item.id === venue.id || item.name === venue.name)) {
            next.push(venue);
          }
        }
        if (primary && !next.some((item) => item.id === primary.id || item.name === primary.name)) {
          next.unshift(primary);
        }
        return next;
      });
      if (primary) setSelectedVenueId(primary.id);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const setPrimaryVenue = useCallback((v: { id: string | number; name: string; city?: string; location?: string }) => {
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
  }, []);

  const addVenue = useCallback((draft: VenueDraft) => {
    let createdId = "";
    setVenuesList((prev) => {
      const venue: OperateVenue = {
        id: venueIdFromName(draft.name, new Set(prev.map((item) => item.id))),
        name: draft.name.trim(),
        location: draft.city.trim(),
        venueType: draft.venueType,
        address: draft.address.trim(),
        city: draft.city.trim(),
        state: draft.state.trim() || undefined,
        pincode: draft.pincode.trim() || undefined,
        openTime: draft.openTime,
        closeTime: draft.closeTime,
        description: draft.description.trim() || undefined,
        sports: draft.sports,
        latitude: draft.latitude.trim() || undefined,
        longitude: draft.longitude.trim() || undefined,
        imageNames: draft.imageNames,
      };
      createdId = venue.id;
      const next = prev.some((item) => item.id === venue.id) ? prev : [...prev, venue];
      persistAddedVenues(next);
      return next;
    });
    setSelectedVenueId(createdId);

    // Also persist to Neon DB if authenticated
    getToken().then((token) => {
      if (!token) return;
      createFirstVenue(token, {
        name: draft.name.trim(),
        city: draft.city.trim(),
        state: draft.state.trim() || undefined,
        address: draft.address.trim(),
        sports: draft.sports,
        openTime: draft.openTime,
        closeTime: draft.closeTime,
        venueType: draft.venueType.toLowerCase(),
        description: draft.description.trim() || undefined,
      }).then(() => {
        refreshVenues();
      }).catch((err) => {
        console.warn("Could not sync created venue with Neon DB:", err);
      });
    });
  }, [getToken, refreshVenues]);

  const value = useMemo<VenueContextValue>(() => {
    const selectedVenue =
      venuesList.find((v) => v.id === selectedVenueId) ?? venuesList[0] ?? OPERATE_VENUES[0];

    return {
      venues: venuesList,
      selectedVenueId: selectedVenue.id,
      selectedVenue,
      setSelectedVenueId,
      setPrimaryVenue,
      addVenue,
      refreshVenues,
    };
  }, [addVenue, refreshVenues, selectedVenueId, setPrimaryVenue, venuesList]);

  return <VenueContext.Provider value={value}>{children}</VenueContext.Provider>;
}


export function useVenue() {
  const ctx = useContext(VenueContext);
  if (!ctx) {
    throw new Error("useVenue must be used within VenueProvider");
  }
  return ctx;
}
