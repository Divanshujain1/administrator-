"use client";
import { useState } from "react";

const STAFF = [
  {
    id: "STF-01",
    name: "Hemant Bhatia",
    role: "Organisation Owner",
    access: "All venues",
    shift: "Flexible",
    phone: "+91 98765 00001",
    status: "Active",
    avatar: "HB",
  },
  {
    id: "STF-02",
    name: "Amit Jadhav",
    role: "Venue Manager",
    access: "Arena 45 Sports Hub",
    shift: "2 PM–11 PM",
    phone: "+91 98765 00002",
    status: "On shift",
    avatar: "AJ",
  },
  {
    id: "STF-03",
    name: "Neha Patil",
    role: "Receptionist",
    access: "Arena 45 Sports Hub",
    shift: "6 AM–3 PM",
    phone: "+91 98765 00003",
    status: "On shift",
    avatar: "NP",
  },
  {
    id: "STF-04",
    name: "Rakesh More",
    role: "Maintenance Staff",
    access: "Arena 45 Sports Hub",
    shift: "9 AM–6 PM",
    phone: "+91 98765 00004",
    status: "Active",
    avatar: "RM",
  },
  {
    id: "STF-05",
    name: "Sunita Kamble",
    role: "Receptionist",
    access: "Arena 45 Sports Hub",
    shift: "3 PM–11 PM",
    phone: "+91 98765 00005",
    status: "Off duty",
    avatar: "SK",
  },
  {
    id: "STF-06",
    name: "Deepak Nair",
    role: "Security",
    access: "Arena 45 Sports Hub",
    shift: "10 PM–6 AM",
    phone: "+91 98765 00006",
    status: "On shift",
    avatar: "DN",
  },
];

const STATUS_STYLES: Record<string, string> = {
  Active: "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30",
  "On shift": "bg-blue-500/15 text-blue-400 border border-blue-500/30",
  "Off duty": "bg-border text-cream-dim border border-border",
  Inactive: "bg-red-500/15 text-red-400 border border-red-500/30",
};

const ROLE_COLORS: Record<string, string> = {
  "Organisation Owner": "text-orange",
  "Venue Manager": "text-amber-400",
  Receptionist: "text-blue-400",
  "Maintenance Staff": "text-purple-400",
  Security: "text-teal-400",
};

const STATS = [
  {
    label: "Total Staff",
    value: "6",
    sub: "Across all venues",
    color: "text-cream",
  },
  {
    label: "Currently On Shift",
    value: "3",
    sub: "Live now",
    color: "text-blue-400",
  },
  {
    label: "Off Today",
    value: "1",
    sub: "Sunita Kamble",
    color: "text-cream-dim",
  },
  {
    label: "Open Roles",
    value: "2",
    sub: "Cashier + Coach",
    color: "text-amber-400",
  },
];

export default function StaffPage() {
  const [search, setSearch] = useState("");
  const filtered = STAFF.filter(
    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.role.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="flex flex-col gap-7">
      {/* Header */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1
            className="text-[32px] font-extrabold tracking-tight text-cream"
            style={{ fontFamily: "var(--font-syne)" }}
          >
            Staff &amp; Permissions
          </h1>
          <p className="mt-1 text-sm text-cream-dim">
            Control branch access, financial visibility, limits, shifts and
            accountability.
          </p>
        </div>
        <button className="mt-4 sm:mt-0 self-start rounded-[3px] bg-orange px-5 py-2.5 text-sm font-bold text-ink hover-accent-lift">
          + Invite Staff
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {STATS.map((s) => (
          <div
            key={s.label}
            className="rounded-lg border border-border bg-dark p-5"
          >
            <p className="text-[11px] font-semibold uppercase tracking-wider text-cream-dim">
              {s.label}
            </p>
            <p
              className={`mt-2 text-3xl font-extrabold ${s.color}`}
              style={{ fontFamily: "var(--font-syne)" }}
            >
              {s.value}
            </p>
            <p className="mt-1 text-[11px] text-cream-dim">{s.sub}</p>
          </div>
        ))}
      </div>

      {/* Table */}
      <div className="rounded-lg border border-border bg-dark overflow-hidden">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <p className="text-sm font-bold text-cream">All Team Members</p>
          <div className="flex items-center gap-3">
            <div className="relative">
              <input
                type="text"
                placeholder="Search staff…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-52 rounded-lg border border-border bg-dark2 px-3 py-2 pl-8 text-xs text-cream placeholder:text-cream-dim outline-none focus:border-orange/50"
              />
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-cream-dim text-xs">
                🔍
              </span>
            </div>
            <select className="rounded-lg border border-border bg-dark2 px-3 py-2 text-xs text-cream-dim outline-none">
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
              <tr className="border-b border-border">
                {[
                  "STAFF",
                  "ROLE",
                  "VENUE ACCESS",
                  "SHIFT",
                  "PHONE",
                  "STATUS",
                  "",
                ].map((h) => (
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
              {filtered.map((s) => (
                <tr
                  key={s.id}
                  className="border-b border-border transition-colors hover:bg-dark2"
                >
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-orange/20 text-xs font-bold text-orange">
                        {s.avatar}
                      </div>
                      <span className="font-bold text-cream">{s.name}</span>
                    </div>
                  </td>
                  <td
                    className={`px-5 py-4 font-semibold text-sm ${ROLE_COLORS[s.role] ?? "text-cream-dim"}`}
                  >
                    {s.role}
                  </td>
                  <td className="px-5 py-4 text-cream-dim text-xs">
                    {s.access}
                  </td>
                  <td className="px-5 py-4 font-mono text-xs text-cream-dim">
                    {s.shift}
                  </td>
                  <td className="px-5 py-4 text-cream-dim text-xs">
                    {s.phone}
                  </td>
                  <td className="px-5 py-4">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${STATUS_STYLES[s.status]}`}
                    >
                      {s.status}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <button className="rounded border border-border bg-dark2 px-3 py-1.5 text-[11px] font-semibold text-cream-dim transition-all hover:border-orange/40 hover:text-cream">
                      Permissions
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="border-t border-border px-5 py-3">
          <p className="text-xs text-cream-dim">
            Showing {filtered.length} of {STAFF.length} staff members
          </p>
        </div>
      </div>
    </div>
  );
}
