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
      <h1 className="font-[family-name:var(--font-syne)] text-3xl font-extrabold tracking-tight text-cream">
        {title}
      </h1>
      <p className="mt-2 max-w-3xl text-sm leading-relaxed text-cream-dim">{subtitle}</p>
      <p className="mt-6 rounded-lg border border-border bg-dark px-5 py-4 text-sm text-cream-dim">
        Placeholder page — functionality will be built in a separate branch.
      </p>
    </header>
  );
}
