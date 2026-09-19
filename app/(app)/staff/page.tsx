"use client";
import { useState } from "react";

const STAFF = [
  { id: "STF-01", name: "Hemant Bhatia",  role: "Organisation Owner",  access: "All venues",         shift: "Flexible",   phone: "+91 98765 00001", status: "Active",   avatar: "HB" },
  { id: "STF-02", name: "Amit Jadhav",    role: "Venue Manager",       access: "Arena 45 Sports Hub", shift: "2 PM–11 PM", phone: "+91 98765 00002", status: "On shift", avatar: "AJ" },
  { id: "STF-03", name: "Neha Patil",     role: "Receptionist",        access: "Arena 45 Sports Hub", shift: "6 AM–3 PM",  phone: "+91 98765 00003", status: "On shift", avatar: "NP" },
  { id: "STF-04", name: "Rakesh More",    role: "Maintenance Staff",   access: "Arena 45 Sports Hub", shift: "9 AM–6 PM",  phone: "+91 98765 00004", status: "Active",   avatar: "RM" },
  { id: "STF-05", name: "Sunita Kamble",  role: "Receptionist",        access: "Arena 45 Sports Hub", shift: "3 PM–11 PM", phone: "+91 98765 00005", status: "Off duty",  avatar: "SK" },
  { id: "STF-06", name: "Deepak Nair",    role: "Security",            access: "Arena 45 Sports Hub", shift: "10 PM–6 AM", phone: "+91 98765 00006", status: "On shift", avatar: "DN" },
];

const STATUS_STYLES: Record<string, string> = {
  "Active":   "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30",
  "On shift": "bg-blue-500/15 text-blue-400 border border-blue-500/30",
  "Off duty": "bg-[#2a2a2a] text-[#555] border border-[#333]",
  "Inactive": "bg-red-500/15 text-red-400 border border-red-500/30",
};

const ROLE_COLORS: Record<string, string> = {
  "Organisation Owner": "text-[#ff4500]",
  "Venue Manager":      "text-amber-400",
  "Receptionist":       "text-blue-400",
  "Maintenance Staff":  "text-purple-400",
  "Security":           "text-teal-400",
};

const STATS = [
  { label: "Total Staff",    value: "6",  sub: "Across all venues",      color: "text-white" },
  { label: "Currently On Shift", value: "3", sub: "Live now",            color: "text-blue-400" },
  { label: "Off Today",      value: "1",  sub: "Sunita Kamble",          color: "text-[#555]" },
  { label: "Open Roles",     value: "2",  sub: "Cashier + Coach",        color: "text-amber-400" },
];

export default function StaffPage() {
  const [search, setSearch] = useState("");
  const filtered = STAFF.filter(s =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    s.role.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex flex-col gap-7">
      {/* Header */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-[26px] font-extrabold tracking-tight text-white" style={{ fontFamily: "var(--font-syne)" }}>
            Staff &amp; Permissions
          </h1>
          <p className="mt-1 text-sm text-[#8f8f94]">Control branch access, financial visibility, limits, shifts and accountability.</p>
        </div>
        <button className="mt-4 sm:mt-0 self-start rounded-[11px] bg-[#ff4500] px-5 py-2.5 text-sm font-bold text-white shadow-[0_0_20px_rgba(255,69,0,0.35)] transition-all hover:opacity-90">
          + Invite Staff
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {STATS.map(s => (
          <div key={s.label} className="rounded-[16px] border border-[#252525] bg-[#141416] p-5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6f6f73]">{s.label}</p>
            <p className={`mt-2 text-3xl font-extrabold ${s.color}`} style={{ fontFamily: "var(--font-syne)" }}>{s.value}</p>
            <p className="mt-1 text-[11px] text-[#555]">{s.sub}</p>
          </div>
        ))}
      </div>

      {/* Table */}
      <div className="rounded-[18px] border border-[#232323] bg-[#0f0f11] overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#1e1e1e] px-5 py-4">
          <p className="text-sm font-bold text-white">All Team Members</p>
          <div className="flex items-center gap-3">
            <div className="relative">
              <input
                type="text"
                placeholder="Search staff…"
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-52 rounded-[10px] border border-[#2a2a2a] bg-[#1a1a1a] px-3 py-2 pl-8 text-xs text-white placeholder-[#555] outline-none focus:border-[#ff4500]/50"
              />
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#555] text-xs">🔍</span>
            </div>
            <select className="rounded-[10px] border border-[#2a2a2a] bg-[#1a1a1a] px-3 py-2 text-xs text-[#b8b8bc] outline-none">
              <option>All statuses</option>
              <option>Active</option>
              <option>On shift</option>
              <option>Off duty</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#1a1a1a]">
                {["STAFF","ROLE","VENUE ACCESS","SHIFT","PHONE","STATUS",""].map(h => (
                  <th key={h} className="px-5 py-3 text-left text-[10px] font-bold uppercase tracking-wider text-[#555]">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map(s => (
                <tr key={s.id} className="border-b border-[#141416] transition-colors hover:bg-[#141416]">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#ff4500]/20 text-xs font-bold text-[#ff4500]">
                        {s.avatar}
                      </div>
                      <span className="font-bold text-white">{s.name}</span>
                    </div>
                  </td>
                  <td className={`px-5 py-4 font-semibold text-sm ${ROLE_COLORS[s.role] ?? "text-[#b8b8bc]"}`}>{s.role}</td>
                  <td className="px-5 py-4 text-[#8f8f94] text-xs">{s.access}</td>
                  <td className="px-5 py-4 font-mono text-xs text-[#b8b8bc]">{s.shift}</td>
                  <td className="px-5 py-4 text-[#6f6f73] text-xs">{s.phone}</td>
                  <td className="px-5 py-4">
                    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${STATUS_STYLES[s.status]}`}>
                      {s.status}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <button className="rounded-[8px] border border-[#2a2a2a] bg-[#1a1a1a] px-3 py-1.5 text-[11px] font-semibold text-[#b8b8bc] transition-all hover:border-[#ff4500]/40 hover:text-white">
                      Permissions
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="border-t border-[#1a1a1a] px-5 py-3">
          <p className="text-xs text-[#555]">Showing {filtered.length} of {STAFF.length} staff members</p>
        </div>
      </div>
    </div>
  );
}
