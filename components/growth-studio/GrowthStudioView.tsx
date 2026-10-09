"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useVenue } from "@/components/operate/VenueContext";
import GrowthStudioHeader from "./GrowthStudioHeader";
import GrowthStudioMetricsStrip from "./GrowthStudioMetrics";
import GrowthStudioOverview from "./GrowthStudioOverview";
import {
  getGrowthStudioData,
  type GrowthOpportunity,
} from "./mockData";
import { fetchOverview, fetchCampaigns } from "@/lib/api";

export default function GrowthStudioView() {
  const router = useRouter();
  const { selectedVenueId, selectedVenue } = useVenue();
  const baseData = useMemo(
    () => getGrowthStudioData(selectedVenueId),
    [selectedVenueId],
  );
  const [liveMetrics, setLiveMetrics] = useState<any>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      fetchOverview().catch(() => null),
      fetchCampaigns().catch(() => null),
    ]).then(([ov, camp]) => {
      if (ov?.overview) {
        setLiveMetrics({
          monthlyRevenue: ov.overview.todayRevenue ? ov.overview.todayRevenue * 30 : 120000,
          revenueChangePct: 12,
          occupancyRate: 74,
          occupancyChangePct: 5,
          activeCampaigns: Array.isArray(camp?.campaigns) ? camp.campaigns.length : 0,
          retentionRate: 85,
        });
      }
    });
  }, [selectedVenueId]);

  const data = useMemo(() => {
    if (!liveMetrics) return baseData;
    return {
      ...baseData,
      metrics: {
        ...baseData.metrics,
        ...liveMetrics,
      },
    };
  }, [baseData, liveMetrics]);

  useEffect(() => {
    setToast(null);
  }, [selectedVenueId]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(t);
  }, [toast]);

  function comingSoon(label: string) {
    setToast(`${label} — coming soon`);
  }

  function onOpportunityAction(opportunity: GrowthOpportunity) {
    switch (opportunity.action) {
      case "create-campaign":
        router.push("/campaigns?create=1");
        break;
      case "promote-open-match":
        router.push("/open-matches");
        break;
      case "view-customers":
        router.push("/customers");
        break;
      case "view-calendar":
        router.push("/calendar");
        break;
      default:
        comingSoon(opportunity.actionLabel);
    }
  }

  function exploreOpportunities() {
    document
      .getElementById("growth-opportunities")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <div>
      <GrowthStudioHeader
        venueName={selectedVenue.name}
        venueLocation={selectedVenue.location}
        onCreateCampaign={() => router.push("/campaigns?create=1")}
        onExploreOpportunities={exploreOpportunities}
      />

      <GrowthStudioMetricsStrip metrics={data.metrics} />

      <GrowthStudioOverview data={data} onOpportunityAction={onOpportunityAction} />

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
