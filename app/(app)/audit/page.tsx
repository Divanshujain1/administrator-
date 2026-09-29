"use client";
import { useEffect, useState } from "react";
import { useVenue } from "@/components/operate/VenueContext";
import { downloadCsv } from "@/components/shell/exportCsv";

const LOGS = [
  { id: "LOG-9921", time: "10 mins ago", user: "Hemant Bhatia", action: "Refund Issued", target: "BK-24037", ip: "192.168.1.5", status: "Success" },
  { id: "LOG-9920", time: "1 hour ago", user: "Amit Jadhav", action: "Price Override", target: "Turf A Booking", ip: "10.0.0.12", status: "Flagged" },
  { id: "LOG-9919", time: "2 hours ago", user: "System", action: "Nightly Backup", target: "Database", ip: "Server", status: "Success" },
  { id: "LOG-9918", time: "4 hours ago", user: "Neha Patil", action: "Membership Sold", target: "MEM-005", ip: "192.168.1.15", status: "Success" },
  { id: "LOG-9917", time: "1 day ago", user: "Hemant Bhatia", action: "Role Modified", target: "Rakesh More", ip: "192.168.1.5", status: "Success" },
];

export default function AuditPage() {
  const { selectedVenueId } = useVenue();
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    setSearch("");
    setToast(null);
  }, [selectedVenueId]);

  const filtered = LOGS.filter(l => l.user.toLowerCase().includes(search.toLowerCase()) || l.action.toLowerCase().includes(search.toLowerCase()));

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  }

  function exportLogs() {
    downloadCsv(
      "audit-logs.csv",
      ["ID", "Time", "User", "Action", "Target", "IP Address", "Status"],
      filtered.map((log) => [log.id, log.time, log.user, log.action, log.target, log.ip, log.status]),
    );
    showToast("Audit logs exported");
  }

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-[32px] font-extrabold tracking-tight text-cream" style={{ fontFamily: "var(--font-syne)" }}>Audit Logs</h1>
          <p className="mt-1 text-sm text-cream-dim">Immutable record of sensitive actions, refunds, and permission changes.</p>
        </div>
        <button type="button" onClick={exportLogs} className="mt-4 sm:mt-0 rounded-[3px] border border-border bg-dark2 px-5 py-2.5 text-sm font-bold text-cream-dim hover:text-cream self-start">
          Export Logs
        </button>
      </div>

      <div className="rounded-lg border border-border bg-dark overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
          <p className="text-sm font-bold text-cream">System Activity</p>
          <input type="text" placeholder="Search user or action…" value={search} onChange={e => setSearch(e.target.value)}
            className="w-52 rounded-lg border border-border bg-dark2 px-3 py-2 text-xs text-cream placeholder:text-cream-dim outline-none focus:border-orange/50" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                {["TIME", "USER", "ACTION", "TARGET", "IP ADDRESS", "STATUS"].map(h => (
                  <th key={h} className="px-5 py-3 text-left text-[10px] font-bold uppercase tracking-wider text-cream-dim">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map(l => (
                <tr key={l.id} className="border-b border-border transition-colors hover:bg-dark2">
                  <td className="px-5 py-4 text-cream-dim text-xs">{l.time}</td>
                  <td className="px-5 py-4 font-bold text-cream">{l.user}</td>
                  <td className="px-5 py-4 text-cream">{l.action}</td>
                  <td className="px-5 py-4 font-mono text-xs text-cream-dim">{l.target}</td>
                  <td className="px-5 py-4 font-mono text-xs text-cream-dim">{l.ip}</td>
                  <td className="px-5 py-4">
                    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${l.status === 'Success' ? 'bg-emerald-500/15 text-emerald-400' : 'bg-amber-500/15 text-amber-400'}`}>
                      {l.status}
                    </span>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-sm text-cream-dim">No audit records match this search.</td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>

      {toast ? (
        <div role="status" className="fixed bottom-6 left-1/2 z-[90] max-w-md -translate-x-1/2 rounded-lg border border-border bg-dark2 px-4 py-3 text-sm font-medium text-cream shadow-lg">
          ✓ {toast}
        </div>
      ) : null}
    </div>
  );
}
