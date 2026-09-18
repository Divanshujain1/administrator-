import { findNavItemByHref, NAV_SUBTITLES } from "@/components/navigation/nav";

type PlaceholderPageProps = {
  routeId: string;
};

export default function PlaceholderPage({ routeId }: PlaceholderPageProps) {
  const item = findNavItemByHref(routeId === "overview" ? "/" : `/${routeId}`);
  const title = item?.label ?? routeId;
  const subtitle = NAV_SUBTITLES[routeId] ?? "Section placeholder for VenueOS shell.";

  return (
    <header className="mb-6">
      <h1 className="text-[26px] font-extrabold tracking-tight text-[#171717]">{title}</h1>
      <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-[#6f6f73]">{subtitle}</p>
      <p className="mt-6 rounded-[14px] border border-[#e8e8ea] bg-white p-5 text-sm text-[#6f6f73]">
        Placeholder page — functionality will be built in a separate branch.
      </p>
    </header>
  );
}
