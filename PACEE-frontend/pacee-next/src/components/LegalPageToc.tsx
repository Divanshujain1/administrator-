"use client";

import { useState } from "react";

type TocItem = { id: string; label: string };

export default function LegalPageToc({ title, toc }: { title: string; toc: TocItem[] }) {
  const [open, setOpen] = useState(false);

  return (
    <aside className="legal-toc" aria-label="On this page">
      <p className="legal-toc-heading">{title}</p>
      <button type="button" className="legal-toc-toggle" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        <span>{title}</span>
        <span className={open ? "legal-toc-chevron open" : "legal-toc-chevron"} aria-hidden="true" />
      </button>
      <nav className={open ? "legal-toc-nav open" : "legal-toc-nav"}>
        {toc.map((item) => (
          <a key={item.id} href={`#${item.id}`} className="legal-toc-link" onClick={() => setOpen(false)}>
            {item.label}
          </a>
        ))}
      </nav>
    </aside>
  );
}
