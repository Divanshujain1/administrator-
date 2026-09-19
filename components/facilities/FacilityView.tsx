"use client";

import { useEffect, useMemo, useState } from "react";
import { useVenue } from "@/components/operate/VenueContext";
import FacilityHeader from "./FacilityHeader";
import FacilityMetricsStrip from "./FacilityMetrics";
import FacilityFilters from "./FacilityFilters";
import FacilityTable from "./FacilityTable";
import FacilityDetailDrawer from "./FacilityDetailDrawer";
import AddFacilityDrawer from "./AddFacilityDrawer";
import EditFacilityDrawer from "./EditFacilityDrawer";
import StatusChangeConfirm from "./StatusChangeConfirm";
import {
  EMPTY_FACILITY_FILTERS,
  computeFacilityMetrics,
  filterFacilities,
  getFacilitiesData,
  nextFacilityIds,
  type Facility,
  type FacilityFiltersState,
  type FacilityStatus,
} from "./mockData";

export default function FacilityView() {
  const { selectedVenueId, selectedVenue } = useVenue();

  const seed = useMemo(
    () => getFacilitiesData(selectedVenueId),
    [selectedVenueId],
  );

  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [filters, setFilters] = useState<FacilityFiltersState>(EMPTY_FACILITY_FILTERS);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [pendingStatus, setPendingStatus] = useState<{
    id: string;
    status: FacilityStatus;
  } | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    setFacilities(seed.map((f) => ({ ...f, operatingHours: { ...f.operatingHours } })));
    setFilters(EMPTY_FACILITY_FILTERS);
    setSelectedId(null);
    setAddOpen(false);
    setEditingId(null);
    setPendingStatus(null);
    setToast(null);
  }, [seed]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(t);
  }, [toast]);

  const metrics = useMemo(() => computeFacilityMetrics(facilities), [facilities]);
  const visible = useMemo(
    () => filterFacilities(facilities, filters),
    [facilities, filters],
  );

  const selected = selectedId
    ? (facilities.find((f) => f.id === selectedId) ?? null)
    : null;
  const editing = editingId
    ? (facilities.find((f) => f.id === editingId) ?? null)
    : null;
  const confirmFacility = pendingStatus
    ? (facilities.find((f) => f.id === pendingStatus.id) ?? null)
    : null;

  function showToast(message: string) {
    setToast(message);
  }

  function comingSoon(label: string) {
    showToast(`${label} — coming soon`);
  }

  function applyStatus(id: string, status: FacilityStatus) {
    setFacilities((prev) =>
      prev.map((f) =>
        f.id === id
          ? {
              ...f,
              status,
              todayClosure: status !== "Open",
            }
          : f,
      ),
    );
    showToast(`${id} set to ${status}`);
  }

  function onRequestStatus(status: FacilityStatus) {
    if (!selected) return;
    if (status === "Closed" || status === "Maintenance") {
      setPendingStatus({ id: selected.id, status });
      return;
    }
    applyStatus(selected.id, status);
  }

  function onCreate(draft: Omit<Facility, "id" | "code">) {
    const ids = nextFacilityIds(facilities, selectedVenueId);
    const created: Facility = { ...draft, ...ids };
    setFacilities((prev) => [created, ...prev]);
    setAddOpen(false);
    setSelectedId(created.id);
    showToast(`${created.code} created`);
  }

  function onSave(updated: Facility) {
    setFacilities((prev) => prev.map((f) => (f.id === updated.id ? updated : f)));
    setEditingId(null);
    setSelectedId(updated.id);
    showToast(`${updated.code} updated`);
  }

  return (
    <div>
      <FacilityHeader
        venueName={selectedVenue.name}
        venueLocation={selectedVenue.location}
        onExport={() => comingSoon("Export")}
        onAdd={() => {
          setSelectedId(null);
          setEditingId(null);
          setAddOpen(true);
        }}
      />

      <FacilityMetricsStrip metrics={metrics} />

      <FacilityFilters
        facilities={facilities}
        filters={filters}
        onChange={setFilters}
        onClear={() => setFilters(EMPTY_FACILITY_FILTERS)}
      />

      <FacilityTable
        facilities={visible}
        selectedId={selectedId}
        onView={(f) => {
          setAddOpen(false);
          setEditingId(null);
          setSelectedId(f.id);
        }}
        onEdit={(f) => {
          setAddOpen(false);
          setSelectedId(null);
          setEditingId(f.id);
        }}
        onClearFilters={() => setFilters(EMPTY_FACILITY_FILTERS)}
        onComingSoon={comingSoon}
      />

      <FacilityDetailDrawer
        facility={selected}
        onClose={() => setSelectedId(null)}
        onEdit={() => {
          if (!selected) return;
          setEditingId(selected.id);
          setSelectedId(null);
        }}
        onRequestStatus={onRequestStatus}
        onComingSoon={comingSoon}
      />

      <AddFacilityDrawer
        open={addOpen}
        venueId={selectedVenueId}
        onClose={() => setAddOpen(false)}
        onCreate={onCreate}
      />

      <EditFacilityDrawer
        facility={editing}
        onClose={() => setEditingId(null)}
        onSave={onSave}
      />

      <StatusChangeConfirm
        facility={confirmFacility}
        nextStatus={pendingStatus?.status ?? null}
        onCancel={() => setPendingStatus(null)}
        onConfirm={() => {
          if (!pendingStatus) return;
          applyStatus(pendingStatus.id, pendingStatus.status);
          setPendingStatus(null);
        }}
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
