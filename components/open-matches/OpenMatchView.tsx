"use client";

import { useEffect, useMemo, useState } from "react";
import { useVenue } from "@/components/operate/VenueContext";
import OpenMatchHeader from "./OpenMatchHeader";
import OpenMatchMetricsStrip from "./OpenMatchMetrics";
import OpenMatchFilters from "./OpenMatchFilters";
import OpenMatchGrid from "./OpenMatchGrid";
import OpenMatchDetailDrawer from "./OpenMatchDetailDrawer";
import CreateOpenMatchDrawer from "./CreateOpenMatchDrawer";
import CancelMatchConfirm from "./CancelMatchConfirm";
import {
  EMPTY_OPEN_MATCH_FILTERS,
  computeOpenMatchMetrics,
  filterOpenMatches,
  getOpenMatchesData,
  nextMatchId,
  remainingSpots,
  type MatchFacility,
  type MatchPlayer,
  type OpenMatch,
  type OpenMatchFiltersState,
} from "./mockData";

export default function OpenMatchView() {
  const { selectedVenueId, selectedVenue } = useVenue();

  const seed = useMemo(
    () => getOpenMatchesData(selectedVenueId),
    [selectedVenueId],
  );

  const [matches, setMatches] = useState<OpenMatch[]>([]);
  const [facilities, setFacilities] = useState<MatchFacility[]>([]);
  const [filters, setFilters] = useState<OpenMatchFiltersState>(EMPTY_OPEN_MATCH_FILTERS);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [cancelId, setCancelId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    setMatches(seed.matches.map((m) => ({ ...m, players: m.players.map((p) => ({ ...p })) })));
    setFacilities(seed.facilities);
    setFilters(EMPTY_OPEN_MATCH_FILTERS);
    setSelectedId(null);
    setCreateOpen(false);
    setCancelId(null);
    setToast(null);
  }, [seed]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(t);
  }, [toast]);

  const metrics = useMemo(() => computeOpenMatchMetrics(matches), [matches]);
  const visible = useMemo(() => filterOpenMatches(matches, filters), [matches, filters]);
  const selected = selectedId ? (matches.find((m) => m.id === selectedId) ?? null) : null;
  const cancelMatch = cancelId ? (matches.find((m) => m.id === cancelId) ?? null) : null;

  function showToast(message: string) {
    setToast(message);
  }

  function comingSoon(label: string) {
    if (label === "Match is full") {
      showToast("Match is full.");
      return;
    }
    showToast(`${label} — coming soon`);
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
              players: [...m.players, { ...player, id }],
              status: m.players.length + 1 >= m.capacity ? "Full" : m.status,
            }
          : m,
      ),
    );
    showToast(`${player.name} added`);
  }

  function onCreate(draft: Omit<OpenMatch, "id" | "createdAt">) {
    const id = nextMatchId(matches);
    const created: OpenMatch = {
      ...draft,
      id,
      createdAt: new Date().toISOString(),
    };
    setMatches((prev) => [created, ...prev]);
    setCreateOpen(false);
    setSelectedId(id);
    showToast(`${id} created`);
  }

  function onConfirmCancel() {
    if (!cancelId) return;
    setMatches((prev) =>
      prev.map((m) => (m.id === cancelId ? { ...m, status: "Cancelled" } : m)),
    );
    showToast(`${cancelId} cancelled`);
    setCancelId(null);
  }

  function onEndMatch() {
    if (!selected) return;
    setMatches((prev) =>
      prev.map((m) => (m.id === selected.id ? { ...m, status: "Completed" } : m)),
    );
    showToast(`${selected.id} completed`);
  }

  return (
    <div>
      <OpenMatchHeader
        venueName={selectedVenue.name}
        venueLocation={selectedVenue.location}
        onExport={() => comingSoon("Export")}
        onCreate={() => {
          setSelectedId(null);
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
          setSelectedId(m.id);
        }}
        onClearFilters={() => setFilters(EMPTY_OPEN_MATCH_FILTERS)}
        onCreate={() => {
          setSelectedId(null);
          setCreateOpen(true);
        }}
        onComingSoon={comingSoon}
      />

      <OpenMatchDetailDrawer
        match={selected}
        onClose={() => setSelectedId(null)}
        onAddPlayer={onAddPlayer}
        onRequestCancel={() => {
          if (selected) setCancelId(selected.id);
        }}
        onEndMatch={onEndMatch}
        onComingSoon={comingSoon}
      />

      <CreateOpenMatchDrawer
        open={createOpen}
        venueId={selectedVenueId}
        matches={matches}
        onClose={() => setCreateOpen(false)}
        onCreate={onCreate}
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
