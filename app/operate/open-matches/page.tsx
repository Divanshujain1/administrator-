import OperatePageHeader from "@/components/operate/OperatePageHeader";
import OperatePlaceholder from "@/components/operate/placeholders/OperatePlaceholder";

export default function OperateOpenMatchesPage() {
  return (
    <>
      <OperatePageHeader
        title="Open Matches"
        description="Public or joinable match sessions hosted at this venue."
      />
      <OperatePlaceholder section="Open Matches" />
    </>
  );
}
