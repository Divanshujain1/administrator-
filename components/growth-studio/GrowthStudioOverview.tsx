import type { GrowthStudioData } from "./mockData";
import GrowthOpportunities from "./GrowthOpportunities";
import GrowthActivity from "./GrowthActivity";
import type { GrowthOpportunity } from "./mockData";

type GrowthStudioOverviewProps = {
  data: GrowthStudioData;
  onOpportunityAction: (opportunity: GrowthOpportunity) => void;
};

export default function GrowthStudioOverview({
  data,
  onOpportunityAction,
}: GrowthStudioOverviewProps) {
  return (
    <div>
      <GrowthOpportunities
        opportunities={data.opportunities}
        onAction={onOpportunityAction}
      />
      <GrowthActivity activity={data.activity} />
    </div>
  );
}
