"use client";

import { useEffect, useMemo, useState } from "react";
import { useVenue } from "@/components/operate/VenueContext";
import { downloadCsv } from "@/components/shell/exportCsv";
import FacilityHeader from "./FacilityHeader";
import FacilityMetricsStrip from "./FacilityMetrics";
import FacilityFilters from "./FacilityFilters";
import FacilityTable from "./FacilityTable";
import FacilityDetailDrawer from "./FacilityDetailDrawer";
import AddFacilityDrawer from "./AddFacilityDrawer";
import EditFacilityDrawer from "./EditFacilityDrawer";
import DuplicateFacilityDrawer from "./DuplicateFacilityDrawer";
import CreateClosureDrawer from "./CreateClosureDrawer";
import StatusChangeConfirm from "./StatusChangeConfirm";
import {
  EMPTY_FACILITY_FILTERS,
  computeFacilityMetrics,
  filterFacilities,
  formatDateKey,
  getFacilitiesData,
  nextClosureId,
  nextFacilityIds,
  type Facility,
  type FacilityClosure,
  type FacilityFiltersState,
  type FacilityStatus,
} from "./mockData";

type FacilityPanel = "duplicate" | "closure" | null;

export default function FacilityView() {
  const { selectedVenueId, selectedVenue } = useVenue();

  const seed = useMemo(
    () => getFacilitiesData(selectedVenueId),
    [selectedVenueId],
  );

  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [closures, setClosures] = useState<FacilityClosure[]>([]);
  const [filters, setFilters] = useState<FacilityFiltersState>(EMPTY_FACILITY_FILTERS);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [panel, setPanel] = useState<FacilityPanel>(null);
  const [pendingStatus, setPendingStatus] = useState<{
    id: string;
    status: FacilityStatus;
  } | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    setFacilities(seed.map((f) => ({ ...f, operatingHours: { ...f.operatingHours } })));
    setClosures([]);
    setFilters(EMPTY_FACILITY_FILTERS);
    setSelectedId(null);
    setAddOpen(false);
    setEditingId(null);
    setPanel(null);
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
  const selectedClosures = selected
    ? closures.filter((c) => c.facilityId === selected.id)
    : [];
  const detailsOpen = selected != null && panel == null;

  function showToast(message: string) {
    setToast(message);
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
    showToast(status === "Archived" ? "Facility archived" : `${id} set to ${status}`);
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

  function onDuplicate(name: string) {
    if (!selected) return;
    const ids = nextFacilityIds(facilities, selectedVenueId);
    const copy: Facility = {
      ...selected,
      ...ids,
      name,
      status: "Open",
      todayClosure: false,
      operatingHours: { ...selected.operatingHours },
    };
    setFacilities((prev) => [copy, ...prev]);
    setPanel(null);
    setSelectedId(copy.id);
    showToast(`${copy.code} created`);
  }

  function onCreateClosure(draft: Omit<FacilityClosure, "id">) {
    const created: FacilityClosure = { ...draft, id: nextClosureId(closures) };
    setClosures((prev) => [created, ...prev]);
    if (draft.date === formatDateKey(new Date())) {
      setFacilities((prev) =>
        prev.map((f) => (f.id === draft.facilityId ? { ...f, todayClosure: true } : f)),
      );
    }
    setPanel(null);
    setSelectedId(draft.facilityId);
    showToast("Closure created");
  }

  function exportVisible() {
    downloadCsv(
      "facilities.csv",
      ["Code", "Name", "Sport", "Type", "Status", "Capacity", "Environment"],
      visible.map((f) => [
        f.code,
        f.name,
        f.sport,
        f.type,
        f.status,
        f.capacity,
        f.environment,
      ]),
    );
    showToast("Facilities exported");
  }

  return (
    <div>
      <FacilityHeader
        venueName={selectedVenue.name}
        venueLocation={selectedVenue.location}
        onExport={exportVisible}
        onAdd={() => {
          setSelectedId(null);
          setEditingId(null);
          setPanel(null);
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
          setPanel(null);
          setSelectedId(f.id);
        }}
        onEdit={(f) => {
          setAddOpen(false);
          setSelectedId(null);
          setPanel(null);
          setEditingId(f.id);
        }}
        onClearFilters={() => setFilters(EMPTY_FACILITY_FILTERS)}
        onMenuAction={(label, f) => {
          setSelectedId(f.id);
          if (label === "Duplicate") setPanel("duplicate");
          if (label === "Archive") applyStatus(f.id, "Archived");
        }}
      />

      <FacilityDetailDrawer
        facility={detailsOpen ? selected : null}
        closures={selectedClosures}
        onClose={() => setSelectedId(null)}
        onEdit={() => {
          if (!selected) return;
          setEditingId(selected.id);
          setSelectedId(null);
        }}
        onRequestStatus={onRequestStatus}
        onCreateClosure={() => setPanel("closure")}
        onArchive={() => {
          if (selected) applyStatus(selected.id, "Archived");
        }}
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

      <DuplicateFacilityDrawer
        facility={panel === "duplicate" ? selected : null}
        onClose={() => setPanel(null)}
        onDuplicate={onDuplicate}
      />

      <CreateClosureDrawer
        open={panel === "closure"}
        facilities={facilities}
        defaultFacilityId={selectedId ?? ""}
        onClose={() => setPanel(null)}
        onCreate={onCreateClosure}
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
