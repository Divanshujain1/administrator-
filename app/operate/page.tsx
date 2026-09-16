import OperatePageHeader from "@/components/operate/OperatePageHeader";
import OperatePlaceholder from "@/components/operate/placeholders/OperatePlaceholder";

export default function OperateOverviewPage() {
  return (
    <>
      <OperatePageHeader
        title="Overview"
        description="High-level view of venue operations, upcoming activity, and facility health."
      />
      <OperatePlaceholder section="Overview" />
    </>
  );
}
