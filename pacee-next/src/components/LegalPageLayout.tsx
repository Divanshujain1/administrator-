import type { ReactNode } from "react";
import LegalPageToc from "@/components/LegalPageToc";

type TocItem = { id: string; label: string };

export default function LegalPageLayout({
  title,
  effectiveDate,
  lastUpdated,
  toc = [],
  children,
}: {
  title: string;
  effectiveDate?: string;
  lastUpdated?: string;
  toc?: TocItem[];
  children: ReactNode;
}) {
  return (
    <main className="legal-page">
      <div className="container">
        <h1>{title}</h1>
        <div className="legal-layout">
          <div>
            {effectiveDate ? <p className="legal-meta">Effective date: {effectiveDate}</p> : null}
            {lastUpdated ? <p className="legal-meta">Last updated: {lastUpdated}</p> : null}
            {children}
          </div>
          {toc.length > 0 ? <LegalPageToc title={title} toc={toc} /> : null}
        </div>
      </div>
    </main>
  );
}
