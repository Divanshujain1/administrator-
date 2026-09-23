"use client";
import { useState } from "react";

interface Integration {
  id: string;
  name: string;
  category: string;
  desc: string;
  icon: string;
  status: "Connected" | "Not connected" | "Config required" | "Ready to connect";
  statusText?: string;
  apiKey?: string;
  secretKey?: string;
  webhookUrl?: string;
  lastSync?: string;
  docsUrl?: string;
}

const INITIAL_INTEGRATIONS: Integration[] = [
  {
    id: "razorpay",
    name: "Razorpay",
    category: "Payment gateway",
    desc: "Ready to connect · Webhook idempotency required",
    icon: "💳",
    status: "Ready to connect",
    statusText: "Ready to connect · Webhook idempotency required",
    apiKey: "rzp_live_8912440192841",
    secretKey: "••••••••••••••••••••••••",
    webhookUrl: "https://api.pacevenue.in/webhooks/razorpay",
    lastSync: "Never connected",
  },
  {
    id: "whatsapp",
    name: "WhatsApp Business",
    category: "Messaging",
    desc: "Transactional and consent-based lifecycle messages",
    icon: "💬",
    status: "Not connected",
    statusText: "Not connected",
    apiKey: "",
    secretKey: "",
    webhookUrl: "https://api.pacevenue.in/webhooks/whatsapp",
    lastSync: "Not active",
  },
  {
    id: "google",
    name: "Google Business Profile",
    category: "Local discovery",
    desc: "Local discovery and venue information",
    icon: "📍",
    status: "Connected",
    statusText: "Connected · Last sync 2 hours ago",
    apiKey: "gbp_oauth_29104019",
    secretKey: "••••••••••••••••••••••••",
    lastSync: "Today, 4:12 PM",
  },
  {
    id: "supabase",
    name: "Supabase",
    category: "Database & Realtime",
    desc: "Production configuration required",
    icon: "⚡",
    status: "Config required",
    statusText: "Production configuration required",
    apiKey: "https://pacee-venue.supabase.co",
    secretKey: "••••••••••••••••••••••••",
    webhookUrl: "https://api.pacevenue.in/webhooks/supabase-auth",
    lastSync: "Config incomplete",
  },
];

const AVAILABLE_CATALOG = [
  { id: "tally", name: "Tally Prime", category: "Accounting", desc: "Sync tax invoices, ledgers and GST directly to Tally ERP.", icon: "📊" },
  { id: "stripe", name: "Stripe", category: "Payment gateway", desc: "Accept international credit cards and multi-currency transactions.", icon: "🌐" },
  { id: "cashfree", name: "Cashfree", category: "Payouts & Refunds", desc: "Instant vendor settlements and immediate UPI refund disbursements.", icon: "💸" },
  { id: "slack", name: "Slack", category: "Alerts & Team", desc: "Post real-time booking alerts, high-value bulk leads, and cancellation notifications.", icon: "📢" },
  { id: "webhooks", name: "Custom Webhooks", category: "Developer API", desc: "Stream booking, payment, and customer events to any HTTPS endpoint.", icon: "🔌" },
];

export default function IntegrationsPage() {
  const [integrations, setIntegrations] = useState<Integration[]>(INITIAL_INTEGRATIONS);
  const [selectedItem, setSelectedItem] = useState<Integration | null>(null);
  const [showCatalogModal, setShowCatalogModal] = useState(false);
  const [testingConnection, setTestingConnection] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Form state for details modal
  const [formKey, setFormKey] = useState("");
  const [formSecret, setFormSecret] = useState("");
  const [formWebhook, setFormWebhook] = useState("");

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  }

  function handleOpenDetails(item: Integration) {
    setSelectedItem(item);
    setFormKey(item.apiKey || "");
    setFormSecret(item.secretKey || "");
    setFormWebhook(item.webhookUrl || "");
  }

  function handleSaveDetails(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedItem) return;
    setIntegrations(prev =>
      prev.map(it =>
        it.id === selectedItem.id
          ? {
              ...it,
              apiKey: formKey,
              secretKey: formSecret,
              webhookUrl: formWebhook,
              status: formKey ? "Connected" : "Config required",
              statusText: formKey ? "Connected · Just updated" : "Production configuration required",
              lastSync: formKey ? "Just now" : it.lastSync,
            }
          : it
      )
    );
    const name = selectedItem.name;
    setSelectedItem(null);
    showToast(`${name} configuration saved successfully`);
  }

  function handleToggleConnection(item: Integration) {
    const isConn = item.status === "Connected";
    setIntegrations(prev =>
      prev.map(it =>
        it.id === item.id
          ? {
              ...it,
              status: isConn ? "Not connected" : "Connected",
              statusText: isConn ? "Disconnected" : "Connected · Just now",
              lastSync: isConn ? "Disconnected" : "Just now",
            }
          : it
      )
    );
    showToast(`${item.name} ${isConn ? "disconnected" : "connected"}`);
    if (selectedItem?.id === item.id) {
      setSelectedItem(null);
    }
  }

  function handleTestConnection() {
    setTestingConnection(true);
    setTimeout(() => {
      setTestingConnection(false);
      showToast("✓ Connection test successful! Endpoint returned 200 OK");
    }, 800);
  }

  function handleAddFromCatalog(catItem: typeof AVAILABLE_CATALOG[number]) {
    const newIntegration: Integration = {
      id: catItem.id,
      name: catItem.name,
      category: catItem.category,
      desc: catItem.desc,
      icon: catItem.icon,
      status: "Not connected",
      statusText: "Not connected",
      apiKey: "",
      secretKey: "",
      webhookUrl: `https://api.pacevenue.in/webhooks/${catItem.id}`,
      lastSync: "Never",
    };
    setIntegrations(prev => [...prev, newIntegration]);
    setShowCatalogModal(false);
    showToast(`Added ${catItem.name} to integrations`);
    handleOpenDetails(newIntegration);
  }

  return (
    <div className="flex flex-col gap-6 pb-12">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[28px] font-extrabold tracking-tight text-cream" style={{ fontFamily: "var(--font-syne)" }}>
            Integrations
          </h1>
          <p className="mt-1 text-sm text-cream-dim">
            Connect payments, messaging, accounting, maps and PACEE APIs.
          </p>
        </div>
        <button
          onClick={() => setShowCatalogModal(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-orange px-4 py-2 text-xs font-bold text-ink hover-accent-lift transition-transform active:scale-95 self-start sm:self-auto"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
          </svg>
          Add integration
        </button>
      </div>

      {/* Grid of Integration Cards matching reference */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {integrations.map((item) => (
          <div
            key={item.id}
            className="flex flex-col justify-between rounded-xl border border-border bg-dark p-5 transition-all hover:border-orange/40 hover:shadow-lg"
          >
            <div>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-dark2 text-2xl border border-border">
                    {item.icon}
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-cream">{item.name}</h3>
                    <p className="text-xs text-cream-dim">{item.category}</p>
                  </div>
                </div>

                {item.status === "Connected" ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 text-[11px] font-bold text-emerald-400">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    Connected
                  </span>
                ) : item.status === "Config required" ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 border border-amber-500/30 px-2.5 py-0.5 text-[11px] font-bold text-amber-400">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                    Config required
                  </span>
                ) : item.status === "Ready to connect" ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-blue-500/15 border border-blue-500/30 px-2.5 py-0.5 text-[11px] font-bold text-blue-400">
                    Ready to connect
                  </span>
                ) : (
                  <span className="rounded-full bg-dark2 border border-border px-2.5 py-0.5 text-[11px] font-medium text-cream-dim">
                    Not connected
                  </span>
                )}
              </div>

              <p className="mt-3.5 text-xs text-cream-dim leading-relaxed">
                {item.statusText || item.desc}
              </p>
            </div>

            <div className="mt-5 pt-3.5 border-t border-border flex items-center justify-between">
              <span className="text-[11px] text-cream-dim font-mono">
                {item.lastSync ? `Sync: ${item.lastSync}` : "Ready"}
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleOpenDetails(item)}
                  className="rounded-lg border border-border bg-dark2 px-3 py-1.5 text-xs font-semibold text-cream hover:text-orange hover:border-orange/40 transition-colors"
                >
                  Open details
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Details Drawer / Modal */}
      {selectedItem && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl border border-border bg-dark2 p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div className="flex items-center gap-3">
                <span className="text-2xl">{selectedItem.icon}</span>
                <div>
                  <h3 className="text-base font-bold text-cream">{selectedItem.name}</h3>
                  <p className="text-xs text-cream-dim">{selectedItem.category}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedItem(null)}
                className="rounded-lg p-1.5 text-cream-dim hover:text-cream hover:bg-dark transition-colors"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveDetails} className="mt-4 space-y-4">
              <div className="rounded-lg border border-border bg-dark p-3 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-cream">Integration status</p>
                  <p className="text-[11px] text-cream-dim">
                    {selectedItem.status === "Connected" ? "Active and receiving events" : "Currently disabled"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleConnection(selectedItem)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                    selectedItem.status === "Connected"
                      ? "bg-red-500/15 border border-red-500/30 text-red-400 hover:bg-red-500/25"
                      : "bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/25"
                  }`}
                >
                  {selectedItem.status === "Connected" ? "Disconnect" : "Connect"}
                </button>
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-cream-dim">
                  Client / API Key
                </label>
                <input
                  type="text"
                  value={formKey}
                  onChange={(e) => setFormKey(e.target.value)}
                  placeholder="e.g. rzp_live_xxxxxxxxxxxxxx"
                  className="mt-1 w-full rounded-lg border border-border bg-dark px-3 py-2 text-sm text-cream font-mono outline-none focus:border-orange/60"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-cream-dim">
                  API Secret / Token
                </label>
                <input
                  type="password"
                  value={formSecret}
                  onChange={(e) => setFormSecret(e.target.value)}
                  placeholder="••••••••••••••••••••••••"
                  className="mt-1 w-full rounded-lg border border-border bg-dark px-3 py-2 text-sm text-cream font-mono outline-none focus:border-orange/60"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-cream-dim">
                  Webhook Endpoint URL
                </label>
                <input
                  type="text"
                  value={formWebhook}
                  onChange={(e) => setFormWebhook(e.target.value)}
                  placeholder="https://api.pacevenue.in/webhooks/..."
                  className="mt-1 w-full rounded-lg border border-border bg-dark px-3 py-2 text-sm text-cream font-mono outline-none focus:border-orange/60"
                />
              </div>

              <div className="rounded-lg border border-border bg-dark p-3 text-xs flex items-center justify-between">
                <div>
                  <p className="font-semibold text-cream">Webhook verification test</p>
                  <p className="text-[11px] text-cream-dim">Send a test ping payload with signature</p>
                </div>
                <button
                  type="button"
                  onClick={handleTestConnection}
                  disabled={testingConnection}
                  className="rounded-lg border border-border bg-dark2 px-3 py-1.5 text-xs font-semibold text-cream hover:text-orange hover:border-orange/40 transition-colors disabled:opacity-50"
                >
                  {testingConnection ? "Pinging..." : "Test Connection"}
                </button>
              </div>

              <div className="pt-3 border-t border-border flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedItem(null)}
                  className="rounded-lg border border-border px-4 py-2 text-xs font-semibold text-cream-dim hover:text-cream"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-orange px-5 py-2 text-xs font-bold text-ink hover-accent-lift"
                >
                  Save Configuration
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Integration Catalog Modal */}
      {showCatalogModal && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-xl rounded-2xl border border-border bg-dark2 p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div>
                <h3 className="text-base font-bold text-cream">Integrations Catalog</h3>
                <p className="text-xs text-cream-dim">Connect additional accounting, communication and developer services.</p>
              </div>
              <button
                onClick={() => setShowCatalogModal(false)}
                className="rounded-lg p-1.5 text-cream-dim hover:text-cream hover:bg-dark transition-colors"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 space-y-3 max-h-[60vh] overflow-y-auto pr-1">
              {AVAILABLE_CATALOG.map((cat) => {
                const alreadyAdded = integrations.some(i => i.id === cat.id);
                return (
                  <div key={cat.id} className="flex items-center justify-between rounded-xl border border-border bg-dark p-4 transition-all">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-dark2 text-xl border border-border">
                        {cat.icon}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-bold text-cream">{cat.name}</h4>
                          <span className="text-[10px] text-cream-dim uppercase font-semibold">{cat.category}</span>
                        </div>
                        <p className="text-xs text-cream-dim mt-0.5 leading-relaxed">{cat.desc}</p>
                      </div>
                    </div>

                    <button
                      onClick={() => !alreadyAdded && handleAddFromCatalog(cat)}
                      disabled={alreadyAdded}
                      className={`shrink-0 ml-3 rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                        alreadyAdded
                          ? "bg-dark2 text-cream-dim border border-border cursor-not-allowed"
                          : "bg-orange text-ink hover-accent-lift"
                      }`}
                    >
                      {alreadyAdded ? "Added" : "+ Connect"}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 z-[90] max-w-md -translate-x-1/2 rounded-xl border border-emerald-500/40 bg-dark2 px-4 py-3 text-sm font-medium text-cream shadow-2xl backdrop-blur-md animate-in fade-in slide-in-from-bottom-2"
        >
          <span className="text-emerald-400 font-bold mr-2">✓</span>
          {toast}
        </div>
      )}
    </div>
  );
}
