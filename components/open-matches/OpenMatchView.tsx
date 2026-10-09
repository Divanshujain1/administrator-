"use client";

import { useEffect, useMemo, useState } from "react";
import { useVenue } from "@/components/operate/VenueContext";
import AddCustomerDrawer from "@/components/customers/AddCustomerDrawer";
import { useQuickBooking } from "@/components/bookings/QuickBookingContext";
import { downloadCsv } from "@/components/shell/exportCsv";
import OpenMatchHeader from "./OpenMatchHeader";
import OpenMatchMetricsStrip from "./OpenMatchMetrics";
import OpenMatchFilters from "./OpenMatchFilters";
import OpenMatchGrid from "./OpenMatchGrid";
import OpenMatchDetailDrawer from "./OpenMatchDetailDrawer";
import CreateOpenMatchDrawer from "./CreateOpenMatchDrawer";
import CancelMatchConfirm from "./CancelMatchConfirm";
import DuplicateMatchDrawer from "./DuplicateMatchDrawer";
import MatchInfoDrawer from "./MatchInfoDrawer";
import CheckPlayersDrawer from "./CheckPlayersDrawer";
import {
  EMPTY_OPEN_MATCH_FILTERS,
  MOCK_CUSTOMERS,
  computeOpenMatchMetrics,
  durationMinutes,
  filterOpenMatches,
  nextMatchId,
  remainingSpots,
  type MatchFacility,
  type MatchPlayer,
  type MockCustomer,
  type OpenMatch,
  type OpenMatchFiltersState,
} from "./mockData";
import {
  fetchEvents,
  createEvent,
  updateEvent,
  archiveEvent,
  fetchFacilities,
} from "@/lib/api";

type MatchPanel = "duplicate" | "players" | "summary" | "details" | "check" | null;

async function shareMatch(match: OpenMatch): Promise<"shared" | "copied"> {
  const text = [
    match.title,
    `${match.date} ${match.startTime}–${match.endTime}`,
    match.facilityName,
    `${remainingSpots(match)} spots left`,
  ].join(" · ");
  if (typeof navigator.share === "function") {
    try {
      await navigator.share({ title: match.title, text });
      return "shared";
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        throw err;
      }
    }
  }
  await navigator.clipboard.writeText(text);
  return "copied";
}

export default function OpenMatchView() {
  const { selectedVenueId, selectedVenue } = useVenue();
  const { customers, addCustomer } = useQuickBooking();

  const [matches, setMatches] = useState<OpenMatch[]>([]);
  const [facilities, setFacilities] = useState<MatchFacility[]>([]);
  const [filters, setFilters] = useState<OpenMatchFiltersState>(EMPTY_OPEN_MATCH_FILTERS);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [cancelId, setCancelId] = useState<string | null>(null);
  const [createCustomerOpen, setCreateCustomerOpen] = useState(false);
  const [panel, setPanel] = useState<MatchPanel>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      setLoading(true);
      const [eventsRes, facsRes] = await Promise.all([
        fetchEvents().catch(() => null),
        fetchFacilities().catch(() => null),
      ]);

      if (eventsRes?.events && Array.isArray(eventsRes.events)) {
        const liveMatches: OpenMatch[] = eventsRes.events.map((e: any, idx: number) => ({
          id: String(e.id),
          venueId: selectedVenueId,
          title: e.name || `Open Match ${idx + 1}`,
          sport: e.sportName || "Box Cricket",
          facilityId: "1",
          facilityName: e.name || "Main Turf",
          date: e.createdAt ? String(e.createdAt).slice(0, 10) : new Date().toISOString().slice(0, 10),
          startTime: "18:00",
          endTime: "19:30",
          durationMinutes: 90,
          level: "Mixed",
          capacity: Number(e.capacity) || 12,
          pricePerPlayer: 350,
          status: e.status === "registration_open" ? "Open" : e.status === "confirmed" ? "Full" : "Draft",
          host: "Venue Team",
          source: "App",
          description: `${e.eventType || "Tournament"} match`,
          notes: "",
          players: [],
          createdAt: e.createdAt ? String(e.createdAt) : new Date().toISOString(),
        }));
        setMatches(liveMatches);
      } else {
        setMatches([]);
      }

      if (facsRes?.facilities && Array.isArray(facsRes.facilities)) {
        setFacilities(
          facsRes.facilities.map((f: any) => ({
            id: String(f.id),
            name: f.name || "Court",
            sport: f.sportName || "Turf",
            status: f.status === "active" ? "Open" : "Maintenance",
          }))
        );
      } else {
        setFacilities([]);
      }
    } catch (err) {
      console.warn("Failed to load open matches from Neon DB:", err);
      setMatches([]);
      setFacilities([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    setFilters(EMPTY_OPEN_MATCH_FILTERS);
    setSelectedId(null);
    setCreateOpen(false);
    setCancelId(null);
    setCreateCustomerOpen(false);
    setPanel(null);
    setToast(null);
  }, [selectedVenueId]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(t);
  }, [toast]);

  const metrics = useMemo(() => computeOpenMatchMetrics(matches), [matches]);
  const visible = useMemo(() => filterOpenMatches(matches, filters), [matches, filters]);
  const selected = selectedId ? (matches.find((m) => m.id === selectedId) ?? null) : null;
  const cancelMatch = cancelId ? (matches.find((m) => m.id === cancelId) ?? null) : null;
  const detailsOpen = selected != null && panel == null && !createCustomerOpen;

  const playerDirectory = useMemo<MockCustomer[]>(() => {
    const fromDirectory = customers.map((c) => ({ id: c.id, name: c.name }));
    const seen = new Set(fromDirectory.map((c) => c.name.toLowerCase()));
    const extras = MOCK_CUSTOMERS.filter((c) => !seen.has(c.name.toLowerCase()));
    return [...fromDirectory, ...extras];
  }, [customers]);

  function showToast(message: string) {
    setToast(message);
  }

  function onAddPlayer(player: Omit<MatchPlayer, "id">) {
    if (!selected) return;
    if (remainingSpots(selected) <= 0) {
      showToast("Match is full.");
      return;
    }
    const id = `${selected.id}-p${selected.players.length + 1}-${Date.now()}`;
    setMatches((prev) =>
      prev.map((m) =>
        m.id === selected.id
          ? {
              ...m,
              players: [...m.players, { ...player, id, checkedIn: false }],
              status: m.players.length + 1 >= m.capacity ? "Full" : m.status,
            }
          : m,
      ),
    );
    showToast(`${player.name} added`);
  }

  async function onCreate(draft: Omit<OpenMatch, "id" | "createdAt">) {
    try {
      const res = await createEvent({
        name: draft.title,
        eventType: "Open Match Tournament",
        capacity: draft.capacity,
        revenue: draft.capacity * draft.pricePerPlayer,
        status: "registration_open",
      });
      const dbE = res?.event as any;
      const created: OpenMatch = {
        ...draft,
        id: dbE?.id ? String(dbE.id) : nextMatchId(matches),
        createdAt: new Date().toISOString(),
      };
      setMatches((prev) => [created, ...prev]);
      showToast(`${created.title} created in Neon DB`);
    } catch (err: any) {
      console.error("Could not save open match to Neon DB:", err);
      showToast(`Error creating match: ${err?.message || "Failed"}`);
    } finally {
      setCreateOpen(false);
    }
  }

  async function onConfirmCancel() {
    if (!cancelId) return;
    setMatches((prev) =>
      prev.map((m) => (m.id === cancelId ? { ...m, status: "Cancelled" } : m)),
    );
    try {
      await updateEvent(cancelId, { status: "cancelled" });
      showToast(`${cancelId} cancelled in Neon DB`);
    } catch {
      showToast(`${cancelId} cancelled`);
    }
    setCancelId(null);
  }

  function closeMatch(id: string) {
    setMatches((prev) =>
      prev.map((m) => (m.id === id ? { ...m, status: "Completed" } : m)),
    );
    showToast("Match closed");
  }

  function togglePlayerCheck(playerId: string) {
    if (!selected) return;
    setMatches((prev) =>
      prev.map((m) =>
        m.id === selected.id
          ? {
              ...m,
              players: m.players.map((p) =>
                p.id === playerId ? { ...p, checkedIn: !p.checkedIn } : p,
              ),
            }
          : m,
      ),
    );
    const player = selected.players.find((p) => p.id === playerId);
    if (player && !player.checkedIn) {
      showToast("Player checked in");
    }
  }

  function duplicateMatch(next: { date: string; startTime: string; endTime: string }) {
    if (!selected) return;
    const id = nextMatchId(matches);
    const created: OpenMatch = {
      ...selected,
      id,
      date: next.date,
      startTime: next.startTime,
      endTime: next.endTime,
      durationMinutes: durationMinutes(next.startTime, next.endTime),
      status: "Open",
      players: [],
      createdAt: new Date().toISOString(),
      title: `${selected.title} (copy)`,
    };
    setMatches((prev) => [created, ...prev]);
    setPanel(null);
    setSelectedId(id);
    showToast("Match duplicated");
  }

  async function onShare(match: OpenMatch) {
    try {
      const result = await shareMatch(match);
      showToast(result === "shared" ? "Match shared" : "Share link copied");
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") return;
      showToast("Unable to share");
    }
  }

  function exportVisible() {
    downloadCsv(
      "open-matches.csv",
      ["ID", "Title", "Sport", "Facility", "Date", "Start", "End", "Status", "Joined", "Capacity"],
      visible.map((m) => [
        m.id,
        m.title,
        m.sport,
        m.facilityName,
        m.date,
        m.startTime,
        m.endTime,
        m.status,
        m.players.length,
        m.capacity,
      ]),
    );
    showToast("Matches exported");
  }

  return (
    <div>
      <OpenMatchHeader
        venueName={selectedVenue.name}
        venueLocation={selectedVenue.location}
        onExport={exportVisible}
        onCreate={() => {
          setSelectedId(null);
          setPanel(null);
          setCreateOpen(true);
        }}
      />

      <OpenMatchMetricsStrip metrics={metrics} />

      <OpenMatchFilters
        matches={matches}
        facilities={facilities}
        filters={filters}
        onChange={setFilters}
        onClear={() => setFilters(EMPTY_OPEN_MATCH_FILTERS)}
      />

      <OpenMatchGrid
        matches={visible}
        selectedId={selectedId}
        onView={(m) => {
          setCreateOpen(false);
          setPanel(null);
          setSelectedId(m.id);
        }}
        onClearFilters={() => setFilters(EMPTY_OPEN_MATCH_FILTERS)}
        onCreate={() => {
          setSelectedId(null);
          setPanel(null);
          setCreateOpen(true);
        }}
        onMenuAction={(label, m) => {
          setSelectedId(m.id);
          if (label === "Duplicate") setPanel("duplicate");
          if (label === "Share") void onShare(m);
        }}
      />

      <OpenMatchDetailDrawer
        match={detailsOpen ? selected : null}
        customers={playerDirectory}
        onClose={() => setSelectedId(null)}
        onAddPlayer={onAddPlayer}
        onRequestCancel={() => {
          if (selected) setCancelId(selected.id);
        }}
        onEndMatch={() => {
          if (selected) closeMatch(selected.id);
        }}
        onCloseMatch={() => {
          if (selected) closeMatch(selected.id);
        }}
        onViewPlayers={() => setPanel("players")}
        onViewSummary={() => setPanel("summary")}
        onViewDetails={() => setPanel("details")}
        onCheckPlayers={() => setPanel("check")}
        onCreateCustomer={() => setCreateCustomerOpen(true)}
      />

      <CreateOpenMatchDrawer
        open={createOpen}
        venueId={selectedVenueId}
        matches={matches}
        onClose={() => setCreateOpen(false)}
        onCreate={onCreate}
      />

      <DuplicateMatchDrawer
        match={panel === "duplicate" ? selected : null}
        onClose={() => setPanel(null)}
        onDuplicate={duplicateMatch}
      />

      <MatchInfoDrawer
        match={
          panel === "players" || panel === "summary" || panel === "details" ? selected : null
        }
        mode={panel === "players" || panel === "summary" || panel === "details" ? panel : null}
        onClose={() => setPanel(null)}
      />

      <CheckPlayersDrawer
        match={panel === "check" ? selected : null}
        onClose={() => setPanel(null)}
        onToggle={togglePlayerCheck}
      />

      <AddCustomerDrawer
        open={createCustomerOpen}
        onClose={() => setCreateCustomerOpen(false)}
        onCreate={(draft) => {
          addCustomer(draft);
          setCreateCustomerOpen(false);
          showToast("Customer created");
        }}
      />

      <CancelMatchConfirm
        match={cancelMatch}
        onCancel={() => setCancelId(null)}
        onConfirm={onConfirmCancel}
      />

      {toast ? (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 z-[100] -translate-x-1/2 rounded-lg border border-border bg-dark2 px-4 py-2.5 text-sm font-medium text-cream shadow-lg"
        >
          {toast}
        </div>
      ) : null}
    </div>
  );
}
