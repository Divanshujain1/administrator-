import OperatePageHeader from "@/components/operate/OperatePageHeader";
import OperatePlaceholder from "@/components/operate/placeholders/OperatePlaceholder";

export default function OperateFacilitiesPage() {
  return (
    <>
      <OperatePageHeader
        title="Facilities"
        description="Courts, turfs, and other bookable spaces at this venue."
      />
      <OperatePlaceholder section="Facilities" />
    </>
  );
}
