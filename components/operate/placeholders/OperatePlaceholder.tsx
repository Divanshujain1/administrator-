type OperatePlaceholderProps = {
  section: string;
};

export default function OperatePlaceholder({ section }: OperatePlaceholderProps) {
  return (
    <div className="rounded-xl border border-dashed border-border bg-dark2/60 px-6 py-16 text-center">
      <p className="font-[family-name:var(--font-syne)] text-lg font-bold text-cream">{section}</p>
      <p className="mt-2 text-sm text-cream-dim">
        Scaffold in place. Full Operate functionality will land in later passes.
      </p>
    </div>
  );
}
