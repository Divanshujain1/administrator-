type OperatePageHeaderProps = {
  title: string;
  description?: string;
};

export default function OperatePageHeader({ title, description }: OperatePageHeaderProps) {
  return (
    <header className="mb-8">
      <h1 className="font-[family-name:var(--font-syne)] text-3xl font-extrabold tracking-tight text-cream">
        {title}
      </h1>
      {description ? <p className="mt-2 max-w-2xl text-sm text-cream-dim">{description}</p> : null}
    </header>
  );
}
