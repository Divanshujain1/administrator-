"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useVenue } from "@/components/operate/VenueContext";
import CampaignHeader from "./CampaignHeader";
import CampaignMetricsStrip from "./CampaignMetrics";
import CampaignFilters from "./CampaignFilters";
import CampaignTable from "./CampaignTable";
import CampaignDetailDrawer from "./CampaignDetailDrawer";
import CreateCampaignDrawer from "./CreateCampaignDrawer";
import {
  EMPTY_CAMPAIGN_FILTERS,
  computeCampaignMetrics,
  filterCampaigns,
  getCampaignsData,
  type Campaign,
  type CampaignFiltersState,
  type CampaignStatus,
} from "./mockData";

export default function CampaignView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { selectedVenueId, selectedVenue } = useVenue();

  const seed = useMemo(
    () => getCampaignsData(selectedVenueId),
    [selectedVenueId],
  );

  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [filters, setFilters] = useState<CampaignFiltersState>(EMPTY_CAMPAIGN_FILTERS);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    setCampaigns(seed.map((c) => ({ ...c })));
    setFilters(EMPTY_CAMPAIGN_FILTERS);
    setSelectedId(null);
    setCreateOpen(false);
    setToast(null);
  }, [seed]);

  useEffect(() => {
    if (searchParams.get("create") === "1") {
      setSelectedId(null);
      setCreateOpen(true);
    }
  }, [searchParams, selectedVenueId]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Change B: metrics from full venue dataset (unfiltered)
  const metrics = useMemo(() => computeCampaignMetrics(campaigns), [campaigns]);
  const visible = useMemo(
    () => filterCampaigns(campaigns, filters),
    [campaigns, filters],
  );

  const selected = selectedId
    ? (campaigns.find((c) => c.id === selectedId) ?? null)
    : null;

  function showToast(message: string) {
    setToast(message);
  }

  function comingSoon(label: string) {
    showToast(`${label} — coming soon`);
  }

  function openCreate() {
    setSelectedId(null);
    setCreateOpen(true);
  }

  function closeCreate() {
    setCreateOpen(false);
    if (searchParams.get("create") === "1") {
      router.replace("/campaigns");
    }
  }

  function onCreate(campaign: Campaign) {
    setCampaigns((prev) => [campaign, ...prev]);
    setCreateOpen(false);
    if (searchParams.get("create") === "1") {
      router.replace("/campaigns");
    }
    setSelectedId(campaign.id);
    showToast(`${campaign.code} created`);
  }

  function onStatusChange(id: string, status: CampaignStatus) {
    setCampaigns((prev) =>
      prev.map((c) => (c.id === id ? { ...c, status } : c)),
    );
    showToast(`${id} set to ${status}`);
  }

  return (
    <div>
      <CampaignHeader
        venueName={selectedVenue.name}
        venueLocation={selectedVenue.location}
        onExport={() => comingSoon("Export")}
        onCreate={openCreate}
      />

      <CampaignMetricsStrip metrics={metrics} />

      <CampaignFilters
        filters={filters}
        onChange={setFilters}
        onClear={() => setFilters(EMPTY_CAMPAIGN_FILTERS)}
      />

      <CampaignTable
        campaigns={visible}
        selectedId={selectedId}
        onView={(c) => {
          setCreateOpen(false);
          setSelectedId(c.id);
        }}
        onClearFilters={() => setFilters(EMPTY_CAMPAIGN_FILTERS)}
        onCreate={openCreate}
        onComingSoon={comingSoon}
      />

      <CampaignDetailDrawer
        campaign={selected}
        onClose={() => setSelectedId(null)}
        onStatusChange={onStatusChange}
        onComingSoon={comingSoon}
      />

      <CreateCampaignDrawer
        open={createOpen}
        venueId={selectedVenueId}
        existing={campaigns}
        onClose={closeCreate}
        onCreate={onCreate}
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
