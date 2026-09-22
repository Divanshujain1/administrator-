import { Suspense } from "react";
import CampaignView from "@/components/campaigns/CampaignView";

export default function Page() {
  return (
    <Suspense fallback={<div className="text-sm text-cream-dim">Loading campaigns…</div>}>
      <CampaignView />
    </Suspense>
  );
}
