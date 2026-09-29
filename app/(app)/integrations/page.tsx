"use client";
import { useEffect, useState } from "react";
import { useVenue } from "@/components/operate/VenueContext";
import { useBodyScrollLock } from "@/components/shell/useBodyScrollLock";

type IntegrationStatus = "Connected" | "Disconnected" | "Beta";

type Integration = {
  id: string;
  name: string;
  category: string;
  desc: string;
  status: IntegrationStatus;
};

const SEED_INTEGRATIONS: Integration[] = [
  { id: "INT-1", name: "Razorpay", category: "Payments", desc: "Accept UPI, Cards, and Netbanking online.", status: "Connected" },
  { id: "INT-2", name: "WhatsApp Business API", category: "Messaging", desc: "Automated booking confirmations and OTPs.", status: "Connected" },
  { id: "INT-3", name: "Tally ERP 9", category: "Accounting", desc: "Sync daily sales, invoices and receipts.", status: "Disconnected" },
  { id: "INT-4", name: "Mailchimp", category: "Marketing", desc: "Sync customer lists for email campaigns.", status: "Disconnected" },
  { id: "INT-5", name: "Google Analytics 4", category: "Analytics", desc: "Track booking conversions on your domain.", status: "Connected" },
  { id: "INT-6", name: "Biometric Access", category: "Hardware", desc: "Turnstile integration for memberships.", status: "Beta" },
];

function statusStyles(status: IntegrationStatus) {
  if (status === "Connected") return "bg-emerald-500/15 text-emerald-400";
  if (status === "Beta") return "bg-purple-500/15 text-purple-400";
  return "bg-border text-cream-dim";
}

function Drawer({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  useBodyScrollLock(open);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[80] flex justify-end">
      <button className="absolute inset-0 scrim" onClick={onClose} aria-label="Close" />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="integrations-drawer-title"
        className="relative z-[81] flex h-full w-full max-w-[480px] flex-col border-l border-border bg-dark shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-border px-6 py-5">
          <p id="integrations-drawer-title" className="text-base font-bold text-cream" style={{ fontFamily: "var(--font-syne)" }}>{title}</p>
          <button type="button" onClick={onClose} className="grid h-8 w-8 place-items-center rounded-lg text-cream-dim hover:bg-dark2 hover:text-cream text-lg" aria-label="Close">✕</button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-5">{children}</div>
      </aside>
    </div>
  );
}

export default function IntegrationsPage() {
  const { selectedVenueId } = useVenue();
  const [integrations, setIntegrations] = useState<Integration[]>(() =>
    SEED_INTEGRATIONS.map((item) => ({ ...item })),
  );
  const [search, setSearch] = useState("");
  const [pending, setPending] = useState<{ type: "connect" | "disconnect"; item: Integration } | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    setIntegrations(SEED_INTEGRATIONS.map((item) => ({ ...item })));
    setSearch("");
    setPending(null);
    setToast(null);
  }, [selectedVenueId]);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  }

  const filtered = integrations.filter(
    (item) =>
      item.name.toLowerCase().includes(search.toLowerCase()) ||
      item.category.toLowerCase().includes(search.toLowerCase()),
  );

  function confirmPending() {
    if (!pending) return;
    const connecting = pending.type === "connect";
    setIntegrations((prev) =>
      prev.map((item) =>
        item.id === pending.item.id
          ? { ...item, status: connecting ? "Connected" : "Disconnected" }
          : item,
      ),
    );
    setPending(null);
    showToast(connecting ? "Integration connected" : "Integration disconnected");
  }

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-[32px] font-extrabold tracking-tight text-cream" style={{ fontFamily: "var(--font-syne)" }}>Integrations</h1>
          <p className="mt-1 text-sm text-cream-dim">Connect VenueOS with your favorite third-party tools.</p>
        </div>
        <div className="relative mt-4 sm:mt-0">
          <input type="text" placeholder="Search integrations…" value={search} onChange={e => setSearch(e.target.value)}
            className="w-52 rounded-lg border border-border bg-dark2 px-3 py-2 pl-8 text-xs text-cream placeholder:text-cream-dim outline-none focus:border-orange/50" />
          <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-cream-dim text-xs">🔍</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map(int => (
          <div key={int.id} className="rounded-xl border border-border bg-dark p-6 flex flex-col h-full">
            <div className="flex justify-between items-start mb-4">
              <span className="inline-flex items-center rounded bg-dark2 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-cream-dim border border-border">
                {int.category}
              </span>
              <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${statusStyles(int.status)}`}>
                {int.status}
              </span>
            </div>
            <h3 className="text-lg font-bold text-cream mb-2" style={{ fontFamily: "var(--font-syne)" }}>{int.name}</h3>
            <p className="text-sm text-cream-dim flex-1 mb-6">{int.desc}</p>
            <button
              type="button"
              onClick={() => setPending({ type: int.status === "Connected" ? "disconnect" : "connect", item: int })}
              className={`w-full rounded-lg py-2.5 text-sm font-bold transition-all ${
                int.status === "Connected"
                  ? "border border-border bg-dark2 text-cream hover:bg-red-500/10 hover:text-red-400 hover:border-red-500/30"
                  : "bg-orange text-ink hover-accent-lift"
              }`}
            >
              {int.status === "Connected" ? "Disconnect" : "Connect"}
            </button>
          </div>
        ))}
      </div>

      <Drawer
        open={Boolean(pending)}
        onClose={() => setPending(null)}
        title={pending?.type === "disconnect" ? "Disconnect integration" : "Connect integration"}
      >
        {pending ? (
          <>
            <p className="text-sm text-cream-dim">
              {pending.type === "connect"
                ? "Marks this integration as connected in local mock state. No third-party account is linked."
                : "Marks this integration as disconnected in local mock state. No remote account is changed."}
            </p>
            <div className="rounded-xl border border-border bg-dark2 p-4 text-sm space-y-1.5">
              <p className="font-bold text-cream">{pending.item.name}</p>
              <p className="text-cream-dim">{pending.item.category}</p>
              <p className="text-cream-dim">{pending.item.desc}</p>
              <p className="text-xs font-semibold uppercase tracking-wider text-cream-dim">Current status: {pending.item.status}</p>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => setPending(null)} className="flex-1 rounded-lg border border-border bg-dark2 py-2.5 text-sm font-semibold text-cream-dim hover:text-cream">Cancel</button>
              <button type="button" onClick={confirmPending} className="flex-1 rounded-lg bg-orange py-2.5 text-sm font-bold text-ink hover-accent-lift">
                {pending.type === "disconnect" ? "Disconnect" : "Connect"}
              </button>
            </div>
          </>
        ) : null}
      </Drawer>

      {toast ? (
        <div role="status" className="fixed bottom-6 left-1/2 z-[90] max-w-md -translate-x-1/2 rounded-lg border border-border bg-dark2 px-4 py-3 text-sm font-medium text-cream shadow-lg">
          ✓ {toast}
        </div>
      ) : null}
    </div>
  );
}
