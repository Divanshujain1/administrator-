"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { NAV_GROUPS } from "@/components/navigation/nav";
import { useVenue, type VenueId } from "@/components/operate/VenueContext";

const MOCK_GROWTH_CREDITS = 520;

function isActive(pathname: string, href: string) {
  if (href === "/overview") return pathname === "/overview" || pathname === "/dashboard";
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
        "fixed inset-y-0 left-0 z-[60] flex w-[270px] flex-col gap-4 border-r border-[#292929] bg-[#111] px-3.5 py-5 text-white transition-transform duration-250",
        "max-[900px]:translate-x-[-100%]",
        mobileOpen ? "max-[900px]:translate-x-0" : "",
      ].join(" ")}
    >
      {/* Brand — matches reference mark + PACEE / VenueOS tagline */}
      <div className="flex items-center gap-[11px] border-b border-[#2d2d2d] px-2 pb-[15px] pt-1.5">
        <div className="grid h-[42px] w-[42px] place-items-center rounded-[13px] bg-[#ff4500] text-base font-black tracking-tighter text-white">
          P
        </div>
        <div>
          <b className="block text-base font-bold tracking-[0.08em]">PACEE</b>
          <small className="text-[11px] text-[#aaa]">VenueOS · Never Play Alone Again</small>
        </div>
      </div>

      {/* Workspace */}
      <div className="rounded-[14px] border border-[#303030] bg-[#191919] p-[11px]">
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
          className="w-full rounded-[11px] border border-[#373737] bg-[#242424] px-3 py-2.5 text-sm text-white outline-none focus:border-[#ff4500] focus:shadow-[0_0_0_3px_rgba(255,69,0,0.10)]"
        >
          {venues.map((venue) => (
            <option key={venue.id} value={venue.id}>
              {venue.name}
            </option>
          ))}
        </select>
      </div>

      {/* Nav */}
      <nav className="grid min-h-0 flex-1 gap-1 overflow-auto pr-1" aria-label="VenueOS">
        {NAV_GROUPS.map((group) => (
          <div key={group.section}>
            <div className="px-[11px] pt-3 pb-1 text-[9px] font-medium tracking-[0.18em] text-[#666] uppercase">
              {group.section}
            </div>
            {group.items.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  className={[
                    "flex w-full items-center gap-2.5 rounded-[10px] px-[11px] py-2.5 text-left text-sm transition-colors",
                    active
                      ? "bg-[#ff4500] font-extrabold text-white"
                      : "bg-transparent font-medium text-[#b8b8bc] hover:bg-[#1f1f1f] hover:text-white",
                  ].join(" ")}
                >
                  <span className="inline-block w-5 text-center text-[15px]" aria-hidden>
                    {item.icon}
                  </span>
                  {item.label}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className="mt-auto grid gap-2.5">
        <div
          className="rounded-[14px] border border-[rgba(255,106,42,0.34)] p-[13px]"
          style={{
            background:
              "linear-gradient(145deg, rgba(255,69,0,0.18), rgba(255,255,255,0.03))",
          }}
        >
          <b className="block text-[22px] font-bold text-white">{MOCK_GROWTH_CREDITS}</b>
          <span className="text-[11px] text-[#aaa]">PACEE Growth Credits</span>
        </div>
        <button
          type="button"
          onClick={onQuickBooking}
          className="rounded-[11px] border border-[#ff4500] bg-[#ff4500] px-3.5 py-2.5 text-sm font-bold text-white transition-opacity hover:opacity-90"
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
        className="fixed top-4 left-4 z-[50] hidden h-10 w-10 items-center justify-center rounded-[10px] border border-[#e8e8ea] bg-white text-lg text-[#171717] max-[900px]:flex"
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
