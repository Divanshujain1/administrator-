"use client";

import { useEffect, useState } from "react";
import AppSidebar from "@/components/shell/AppSidebar";

const STORAGE_KEY = "venueos-sidebar-collapsed";

export default function AppShell({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem("pacee-venue-sidebar-collapsed");
      setCollapsed(stored === "1");
    } catch {
      /* ignore */
    }
    setReady(true);
  }, []);

  function toggleCollapsed() {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
      } catch {
        /* ignore */
      }
      return next;
    });
  }

  return (
    <div className="min-h-screen bg-black text-cream">
      <AppSidebar collapsed={collapsed} onToggleCollapsed={toggleCollapsed} />
      <main
        className={[
          "min-h-screen min-w-0 bg-black transition-[padding] duration-250 max-[900px]:pl-0 max-[900px]:pt-16",
          ready && collapsed ? "pl-[72px]" : "pl-[270px]",
        ].join(" ")}
      >
        <div className="mx-auto max-w-[1700px] px-8 py-8">{children}</div>
      </main>
    </div>
  );
}
