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
  type Weekday,
  type DayHours,
} from "./mockData";
import {
  fetchFacilities,
  createFacility,
  updateFacility,
  deleteFacility,
} from "@/lib/api";

const DEFAULT_HOURS: Record<Weekday, DayHours> = {
  monday: { open: "06:00", close: "23:00" },
  tuesday: { open: "06:00", close: "23:00" },
  wednesday: { open: "06:00", close: "23:00" },
  thursday: { open: "06:00", close: "23:00" },
  friday: { open: "06:00", close: "23:00" },
  saturday: { open: "06:00", close: "23:00" },
  sunday: { open: "06:00", close: "23:00" },
};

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
    let active = true;
    fetchFacilities()
      .then((res) => {
        if (!active) return;
        if (res?.facilities && Array.isArray(res.facilities)) {
          const dbItems: Facility[] = res.facilities.map((f: any, idx: number) => ({
            id: String(f.id),
            code: `FAC-${String(f.id).padStart(3, "0")}`,
            venueId: selectedVenueId,
            name: f.name || `Facility ${idx + 1}`,
            type: "Court",
            sport: f.sportName || "Multi-sport",
            environment: "Indoor",
            status: f.status === "active" ? "Open" : f.status === "inactive" ? "Closed" : "Maintenance",
            capacity: 10,
            description: f.description || "",
            basePrice: 500,
            peakPrice: 800,
            offPeakPrice: 500,
            todayClosure: f.status !== "active",
            operatingHours: DEFAULT_HOURS,
          }));
          setFacilities(dbItems);
        } else {
          setFacilities([]);
        }
      })
      .catch((err) => {
        console.warn("Failed to load facilities from Neon DB:", err);
        if (active) setFacilities([]);
      });

    setClosures([]);
    setFilters(EMPTY_FACILITY_FILTERS);
    setSelectedId(null);
    setAddOpen(false);
    setEditingId(null);
    setPanel(null);
    setPendingStatus(null);
    setToast(null);

    return () => {
      active = false;
    };
  }, [seed, selectedVenueId]);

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

  async function applyStatus(id: string, status: FacilityStatus) {
    if (status === "Archived") {
      setFacilities((prev) => prev.filter((f) => f.id !== id));
      setSelectedId(null);
      showToast("Facility archived");
      try {
        await deleteFacility(id);
      } catch (err) {
        console.warn("Could not archive facility on Neon DB:", err);
      }
      return;
    }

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
    try {
      await updateFacility(id, {
        status: status === "Open" ? "active" : "inactive",
      });
    } catch (err) {
      console.warn("Could not update facility status on Neon DB:", err);
    }
  }

  function onRequestStatus(status: FacilityStatus) {
    if (!selected) return;
    if (status === "Closed" || status === "Maintenance") {
      setPendingStatus({ id: selected.id, status });
      return;
    }
    applyStatus(selected.id, status);
  }

  async function onCreate(draft: Omit<Facility, "id" | "code">) {
    const ids = nextFacilityIds(facilities, selectedVenueId);
    const created: Facility = { ...draft, ...ids };
    setFacilities((prev) => [created, ...prev]);
    setAddOpen(false);
    setSelectedId(created.id);
    showToast(`${created.code} created`);

    try {
      const res = await createFacility({
        name: draft.name,
        description: draft.description,
        sportId: 1,
      });
      if ((res as any)?.facility?.id) {
        setFacilities((prev) =>
          prev.map((f) => (f.id === created.id ? { ...f, id: String((res as any).facility.id) } : f))
        );
      }
    } catch (err) {
      console.warn("Could not save facility to Neon DB:", err);
    }
  }

  async function onSave(updated: Facility) {
    setFacilities((prev) => prev.map((f) => (f.id === updated.id ? updated : f)));
    setEditingId(null);
    setSelectedId(updated.id);
    showToast(`${updated.code} updated`);
    try {
      await updateFacility(updated.id, {
        name: updated.name,
        description: updated.description,
        status: updated.status === "Open" ? "active" : "inactive",
      });
    } catch (err) {
      console.warn("Could not save facility update to Neon DB:", err);
    }
  }

  async function onDuplicate(name: string) {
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

    try {
      const res = await createFacility({
        name,
        description: selected.description || `${name} duplicated facility`,
        sportId: 1,
      });
      if ((res as any)?.facility?.id) {
        const realId = String((res as any).facility.id);
        setFacilities((prev) =>
          prev.map((f) => (f.id === copy.id ? { ...f, id: realId } : f))
        );
      }
    } catch (err) {
      console.warn("Could not save duplicated facility to Neon DB:", err);
    }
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
