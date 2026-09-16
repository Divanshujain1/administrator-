import OperatePageHeader from "@/components/operate/OperatePageHeader";
import OperatePlaceholder from "@/components/operate/placeholders/OperatePlaceholder";

export default function OperateBookingsPage() {
  return (
    <>
      <OperatePageHeader
        title="Bookings"
        description="Review, filter, and manage individual facility bookings."
      />
      <OperatePlaceholder section="Bookings" />
    </>
  );
}
