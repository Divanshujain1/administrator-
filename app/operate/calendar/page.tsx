import OperatePageHeader from "@/components/operate/OperatePageHeader";
import OperatePlaceholder from "@/components/operate/placeholders/OperatePlaceholder";

export default function OperateCalendarPage() {
  return (
    <>
      <OperatePageHeader
        title="Calendar"
        description="Schedule and availability across courts, turfs, and time slots."
      />
      <OperatePlaceholder section="Calendar" />
    </>
  );
}
