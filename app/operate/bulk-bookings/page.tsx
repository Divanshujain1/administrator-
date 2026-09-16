import OperatePageHeader from "@/components/operate/OperatePageHeader";
import OperatePlaceholder from "@/components/operate/placeholders/OperatePlaceholder";

export default function OperateBulkBookingsPage() {
  return (
    <>
      <OperatePageHeader
        title="Bulk Bookings"
        description="Create and manage multi-slot or recurring booking batches."
      />
      <OperatePlaceholder section="Bulk Bookings" />
    </>
  );
}
