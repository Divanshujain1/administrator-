"use client";

import { useEffect, useState } from "react";
import { useVenue } from "@/components/operate/VenueContext";
import BrowseArticlesDrawer from "@/components/support/BrowseArticlesDrawer";
import NewTicketDrawer from "@/components/support/NewTicketDrawer";
import TicketDetailsDrawer from "@/components/support/TicketDetailsDrawer";
import {
  getArticlesData,
  type SupportTicket,
} from "@/components/support/mockData";
import {
  fetchSupportTickets,
  createSupportTicket,
} from "@/lib/api";

export default function SupportPage() {
  const { selectedVenueId } = useVenue();
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [articles] = useState(() => getArticlesData());
  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [detailsId, setDetailsId] = useState<string | null>(null);
  const [articlesOpen, setArticlesOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchSupportTickets()
      .then((res) => {
        if (!active) return;
        if (res?.tickets && Array.isArray(res.tickets)) {
          const dbTickets: SupportTicket[] = res.tickets.map((t: any) => ({
            id: String(t.id).length > 8 ? `TK-${String(t.id).slice(0, 4).toUpperCase()}` : String(t.id),
            subject: t.subject || "Support Inquiry",
            category: t.category || "General",
            priority: (t.priority === "high" ? "High" : t.priority === "low" ? "Low" : "Medium") as any,
            status: t.status === "open" ? "Open" : t.status === "resolved" ? "Resolved" : "In Progress",
            date: t.createdAt ? String(t.createdAt).split("T")[0] : "2026-03-01",
            description: t.description || "Ticket logged in VenueOS.",
            created: t.createdAt ? String(t.createdAt).split("T")[0] : "2026-03-01",
          }));
          setTickets(dbTickets);
        } else {
          setTickets([]);
        }
      })
      .catch((err) => {
        console.warn("Failed to load support tickets from Neon DB:", err);
        if (active) setTickets([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    setSearch("");
    setCreateOpen(false);
    setDetailsId(null);
    setArticlesOpen(false);
    setToast(null);

    return () => {
      active = false;
    };
  }, [selectedVenueId]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(t);
  }, [toast]);

  const filtered = tickets.filter((t) =>
    t.subject.toLowerCase().includes(search.toLowerCase()),
  );
  const selected = detailsId ? tickets.find((t) => t.id === detailsId) ?? null : null;

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1
            className="text-[32px] font-extrabold tracking-tight text-cream"
            style={{ fontFamily: "var(--font-syne)" }}
          >
            Help & Support
          </h1>
          <p className="mt-1 text-sm text-cream-dim">
            Create support tickets, view documentation, and get onboarding help.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="mt-4 sm:mt-0 rounded-[3px] bg-orange px-5 py-2.5 text-sm font-bold text-ink hover-accent-lift self-start"
        >
          + New Ticket
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="col-span-2 rounded-lg border border-border bg-dark overflow-hidden flex flex-col">
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <p className="text-sm font-bold text-cream">Your Support Tickets</p>
            <input
              type="text"
              placeholder="Search tickets…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-40 rounded-lg border border-border bg-dark2 px-3 py-2 text-xs text-cream outline-none focus:border-orange/50"
            />
          </div>
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  {["ID", "SUBJECT", "STATUS", "PRIORITY", "UPDATED"].map((h) => (
                    <th
                      key={h}
                      className="px-5 py-3 text-left text-[10px] font-bold uppercase tracking-wider text-cream-dim"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((t) => (
                  <tr
                    key={t.id}
                    tabIndex={0}
                    role="button"
                    aria-label={`Open ticket ${t.id}`}
                    onClick={() => setDetailsId(t.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setDetailsId(t.id);
                      }
                    }}
                    className="border-b border-border transition-colors hover:bg-dark2 cursor-pointer"
                  >
                    <td className="px-5 py-4 font-mono text-xs text-orange">{t.id}</td>
                    <td className="px-5 py-4 font-bold text-cream">{t.subject}</td>
                    <td className="px-5 py-4 text-xs">
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 font-bold ${
                          t.status === "Open"
                            ? "bg-amber-500/15 text-amber-400"
                            : t.status === "Resolved"
                              ? "bg-emerald-500/15 text-emerald-400"
                              : "bg-blue-500/15 text-blue-400"
                        }`}
                      >
                        {t.status}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-cream-dim text-xs">{t.priority}</td>
                    <td className="px-5 py-4 text-cream-dim text-xs">{t.date}</td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-5 py-8 text-center text-cream-dim">
                      No tickets found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="flex flex-col gap-5">
          <div className="rounded-xl border border-border bg-dark p-6">
            <h3
              className="text-lg font-bold text-cream mb-2"
              style={{ fontFamily: "var(--font-syne)" }}
            >
              Contact Account Manager
            </h3>
            <p className="text-sm text-cream-dim mb-4">
              For urgent business queries or escalations, contact your dedicated account manager.
            </p>
            <p className="font-bold text-cream mb-1">Riya Desai</p>
            <p className="text-sm text-cream-dim">riya.d@pacevenue.com</p>
            <p className="text-sm text-cream-dim">+91 99999 88888</p>
          </div>
          <div className="rounded-xl border border-border bg-dark p-6">
            <h3
              className="text-lg font-bold text-cream mb-2"
              style={{ fontFamily: "var(--font-syne)" }}
            >
              Knowledge Base
            </h3>
            <p className="text-sm text-cream-dim mb-4">
              Read articles on how to set up your venue, configure GST, and more.
            </p>
            <button
              type="button"
              onClick={() => setArticlesOpen(true)}
              className="w-full rounded-lg border border-border bg-dark2 py-2.5 text-sm font-bold text-cream hover:bg-dark hover:border-orange/50 transition-colors"
            >
              Browse Articles ↗
            </button>
          </div>
        </div>
      </div>

      <NewTicketDrawer
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreate={async (draft) => {
          try {
            const res = await createSupportTicket({
              subject: draft.subject,
              category: draft.category,
              priority: draft.priority,
              description: draft.description || draft.subject,
            });
            const dbT = res?.ticket as any;
            const created: SupportTicket = {
              ...draft,
              id: dbT?.id ? (String(dbT.id).length > 8 ? `TCK-${String(dbT.id).slice(0, 4).toUpperCase()}` : String(dbT.id)) : `TCK-${Date.now().toString().slice(-4)}`,
            };
            setTickets((prev) => [created, ...prev]);
            setToast(`Ticket "${created.subject}" saved to Neon DB`);
          } catch (err: any) {
            console.error("Could not save ticket to Neon DB:", err);
            setToast(`Error saving ticket: ${err?.message || "Failed"}`);
          } finally {
            setCreateOpen(false);
          }
        }}
      />

      <TicketDetailsDrawer ticket={selected} onClose={() => setDetailsId(null)} />

      <BrowseArticlesDrawer
        open={articlesOpen}
        articles={articles}
        onClose={() => setArticlesOpen(false)}
      />

      {toast ? (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 z-[100] max-w-md -translate-x-1/2 rounded-lg border border-border bg-dark2 px-4 py-3 text-sm font-medium text-cream shadow-lg"
        >
          {toast}
        </div>
      ) : null}
    </div>
  );
}
