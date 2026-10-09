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
  type Campaign,
  type CampaignFiltersState,
  type CampaignStatus,
} from "./mockData";
import {
  fetchCampaigns,
  createCampaign,
  updateCampaign,
} from "@/lib/api";

export default function CampaignView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { selectedVenueId, selectedVenue } = useVenue();

  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [filters, setFilters] = useState<CampaignFiltersState>(EMPTY_CAMPAIGN_FILTERS);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadCampaigns = async () => {
    try {
      setLoading(true);
      const res = await fetchCampaigns();
      if (res?.campaigns && Array.isArray(res.campaigns)) {
        const dbItems: Campaign[] = res.campaigns.map((c: any, idx: number) => ({
          id: String(c.id),
          venueId: selectedVenueId,
          name: c.name || `Campaign ${idx + 1}`,
          code: `CMP-${String(c.id).slice(0, 4).toUpperCase()}`,
          channel: (c.channel || "WhatsApp") as any,
          audience: c.audience || "All Customers",
          description: c.description || "",
          objective: (c.objective || "Fill Empty Slots") as any,
          startDate: c.startDate ? String(c.startDate).split("T")[0] : "2026-03-01",
          endDate: c.endDate ? String(c.endDate).split("T")[0] : "2026-03-31",
          status: (c.status === "active" ? "Active" : c.status === "completed" ? "Completed" : "Draft") as CampaignStatus,
          budgetCredits: Number(c.budget) || 100,
          reach: Number(c.reach) || 0,
          bookings: Number(c.bookings) || 0,
          revenue: Number(c.revenue) || 0,
          creditsSpent: Number(c.creditsUsed) || 0,
        }));
        setCampaigns(dbItems);
      } else {
        setCampaigns([]);
      }
    } catch (err) {
      console.warn("Failed to load campaigns from Neon DB:", err);
      setCampaigns([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCampaigns();
    setFilters(EMPTY_CAMPAIGN_FILTERS);
    setSelectedId(null);
    setCreateOpen(false);
    setToast(null);
  }, [selectedVenueId]);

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

  async function onCreate(campaign: Campaign) {
    try {
      const res = await createCampaign({
        name: campaign.name,
        objective: campaign.objective,
        audience: campaign.audience,
        channel: campaign.channel,
        startDate: campaign.startDate,
        endDate: campaign.endDate,
        budget: campaign.budgetCredits,
        description: campaign.description,
      });
      const dbC = res?.campaign as any;
      const saved: Campaign = {
        ...campaign,
        id: dbC?.id ? String(dbC.id) : campaign.id,
      };
      setCampaigns((prev) => [saved, ...prev]);
      setToast(`Campaign "${saved.name}" saved to Neon DB`);
    } catch (err: any) {
      console.error("Could not save campaign to Neon DB:", err);
      setToast(`Error saving campaign: ${err?.message || "Failed"}`);
    } finally {
      setCreateOpen(false);
      if (searchParams.get("create") === "1") {
        router.replace("/campaigns");
      }
    }
  }

  async function onStatusChange(id: string, status: CampaignStatus) {
    setCampaigns((prev) =>
      prev.map((c) => (c.id === id ? { ...c, status } : c)),
    );
    try {
      await updateCampaign(id, {
        status: status === "Active" ? "active" : status === "Completed" ? "completed" : "draft",
      });
      showToast(`${id} set to ${status} in Neon DB`);
    } catch {
      showToast(`${id} set to ${status}`);
    }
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
