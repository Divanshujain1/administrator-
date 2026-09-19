"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { NAV_GROUPS } from "@/components/navigation/nav";
import { useVenue, type VenueId } from "@/components/operate/VenueContext";

const MOCK_GROWTH_CREDITS = 520;

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function AppSidebar() {
  const pathname = usePathname();
  const { venues, selectedVenueId, setSelectedVenueId } = useVenue();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  function onQuickBooking() {
    window.alert("Quick booking — coming soon (shell placeholder).");
  }

  const sidebar = (
    <aside
      className={[
        "fixed inset-y-0 left-0 z-[60] flex w-[270px] flex-col overflow-hidden border-r border-border bg-[#111] text-white transition-transform duration-250",
        "max-[900px]:-translate-x-full",
        mobileOpen ? "max-[900px]:translate-x-0" : "",
      ].join(" ")}
    >
      {/* Top: brand + workspace (fixed height) */}
      <div className="shrink-0 space-y-3 px-3.5 pt-5 pb-3">
        <div className="flex items-center gap-3 px-1">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-[12px] bg-orange text-sm font-black tracking-tighter text-white">
            P
          </div>
          <div className="min-w-0">
            <p className="truncate text-[15px] font-bold tracking-[0.08em]">PACEE</p>
            <p className="truncate text-[11px] text-[#aaa]">VenueOS</p>
          </div>
        </div>

        <div className="rounded-xl border border-[#303030] bg-[#191919] p-2.5">
          <label
            htmlFor="venue-switcher"
            className="mb-1.5 block text-[10px] font-bold tracking-[0.13em] text-[#8f8f94] uppercase"
          >
            Workspace
          </label>
          <select
            id="venue-switcher"
            value={selectedVenueId}
            onChange={(e) => setSelectedVenueId(e.target.value as VenueId)}
            className="w-full rounded-lg border border-[#373737] bg-[#242424] px-2.5 py-2 text-sm text-white outline-none focus:border-orange focus:shadow-[0_0_0_3px_rgba(255,69,0,0.10)]"
          >
            {venues.map((venue) => (
              <option key={venue.id} value={venue.id}>
                {venue.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Middle: scrollable nav only */}
      <nav
        className="sidebar-scroll min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-2.5 pb-2"
        aria-label="VenueOS"
      >
        {NAV_GROUPS.map((group) => (
          <div key={group.section} className="space-y-0.5">
            <div className="px-2.5 pb-1 text-[9px] font-medium tracking-[0.16em] text-[#666] uppercase">
              {group.section}
            </div>
            {group.items.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  className={[
                    "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] transition-colors",
                    active
                      ? "bg-orange font-bold text-white"
                      : "font-medium text-[#b8b8bc] hover:bg-[#1f1f1f] hover:text-white",
                  ].join(" ")}
                >
                  <span
                    className="inline-flex w-5 shrink-0 items-center justify-center text-[14px] leading-none"
                    aria-hidden
                  >
                    {item.icon}
                  </span>
                  <span className="min-w-0 truncate">{item.label}</span>
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Bottom: credits + CTA (never overlaps nav) */}
      <div className="shrink-0 space-y-2.5 border-t border-[#2d2d2d] bg-[#111] px-3.5 py-3">
        <div
          className="rounded-xl border border-[rgba(255,106,42,0.34)] px-3 py-2.5"
          style={{
            background:
              "linear-gradient(145deg, rgba(255,69,0,0.18), rgba(255,255,255,0.03))",
          }}
        >
          <p className="text-xl font-bold leading-none text-white">{MOCK_GROWTH_CREDITS}</p>
          <p className="mt-1 text-[11px] text-[#aaa]">PACEE Growth Credits</p>
        </div>
        <button
          type="button"
          onClick={onQuickBooking}
          className="w-full rounded-lg border border-orange bg-orange px-3 py-2.5 text-sm font-bold text-white transition-opacity hover:opacity-90"
        >
          + Quick booking
        </button>
      </div>
    </aside>
  );

  return (
    <>
      <button
        type="button"
        aria-label="Open navigation"
        onClick={() => setMobileOpen(true)}
        className="fixed top-4 left-4 z-[50] hidden h-10 w-10 items-center justify-center rounded-lg border border-border bg-dark text-lg text-cream max-[900px]:flex"
      >
        ☰
      </button>

      {mobileOpen ? (
        <button
          type="button"
          aria-label="Close navigation"
          className="fixed inset-0 z-[55] hidden bg-black/50 max-[900px]:block"
          onClick={() => setMobileOpen(false)}
        />
      ) : null}

      {sidebar}
    </>
  );
}
