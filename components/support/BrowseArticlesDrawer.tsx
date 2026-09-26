"use client";

import { useEffect, useState } from "react";
import { useBodyScrollLock } from "@/components/shell/useBodyScrollLock";
import type { SupportArticle } from "./mockData";

type BrowseArticlesDrawerProps = {
  open: boolean;
  articles: SupportArticle[];
  onClose: () => void;
};

export default function BrowseArticlesDrawer({
  open,
  articles,
  onClose,
}: BrowseArticlesDrawerProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  useBodyScrollLock(open);

  useEffect(() => {
    if (!open) return;
    setSelectedId(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const selected = articles.find((a) => a.id === selectedId) ?? null;

  return (
    <div className="fixed inset-0 z-[80] flex justify-end">
      <button type="button" className="absolute inset-0 scrim" aria-label="Close" onClick={onClose} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="browse-articles-title"
        className="relative z-[81] flex h-full w-full max-w-md flex-col border-l border-border bg-dark"
      >
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div>
            <h2
              id="browse-articles-title"
              className="font-[family-name:var(--font-syne)] text-2xl font-extrabold text-cream"
            >
              {selected ? selected.title : "Knowledge Base"}
            </h2>
            <p className="mt-1 text-sm text-cream-dim">
              {selected ? selected.category : "Local help articles for VenueOS."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-border px-2 py-1 text-sm text-cream-dim hover:text-cream"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
          {selected ? (
            <p className="text-sm leading-relaxed text-cream">{selected.body}</p>
          ) : (
            articles.map((article) => (
              <button
                key={article.id}
                type="button"
                onClick={() => setSelectedId(article.id)}
                className="w-full rounded-lg border border-border bg-dark2 px-3 py-3 text-left hover:border-orange/40"
              >
                <p className="text-[11px] font-semibold uppercase tracking-wide text-cream-dim">
                  {article.category}
                </p>
                <p className="mt-1 text-sm font-bold text-cream">{article.title}</p>
              </button>
            ))
          )}
        </div>

        <div className="flex shrink-0 gap-2 border-t border-border px-5 py-4">
          {selected ? (
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              className="flex-1 rounded-lg border border-border px-3.5 py-2.5 text-sm font-medium text-cream-dim hover:text-cream"
            >
              Back to articles
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-lg border border-border px-3.5 py-2.5 text-sm font-medium text-cream-dim hover:text-cream"
            >
              Close
            </button>
          )}
        </div>
      </aside>
    </div>
  );
}
