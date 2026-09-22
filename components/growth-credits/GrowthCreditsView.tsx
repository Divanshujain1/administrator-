"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useVenue } from "@/components/operate/VenueContext";
import GrowthCreditsHeader from "./GrowthCreditsHeader";
import CreditsBalanceCard from "./CreditsBalanceCard";
import CreditsUsage from "./CreditsUsage";
import CreditsHistory from "./CreditsHistory";
import CreditsInfo from "./CreditsInfo";
import { getGrowthCreditsData } from "./mockData";

export default function GrowthCreditsView() {
  const router = useRouter();
  const { selectedVenueId, selectedVenue } = useVenue();
  const data = useMemo(
    () => getGrowthCreditsData(selectedVenueId),
    [selectedVenueId],
  );
  const [toast, setToast] = useState<string | null>(null);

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

  return (
    <div>
      <GrowthCreditsHeader
        venueName={selectedVenue.name}
        venueLocation={selectedVenue.location}
        onExplore={() => router.push("/growth#growth-opportunities")}
        onViewCampaigns={() => router.push("/campaigns")}
        onTopUp={() => comingSoon("Top up")}
      />

      <CreditsBalanceCard
        available={data.available}
        usedThisMonth={data.usedThisMonth}
        expiringSoon={data.expiringSoon}
        onUseCredits={() => router.push("/campaigns")}
      />

      <CreditsUsage usage={data.usage} />
      <CreditsHistory history={data.history} />
      <CreditsInfo />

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
