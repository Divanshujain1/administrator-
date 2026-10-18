"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { AuthProvider } from "@/components/AuthProvider";
import { LocationProvider } from "@/components/LocationProvider";
import Footer from "@/components/Footer";
import Header from "@/components/Header";

export default function SiteChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/signin") {
    return <AuthProvider>{children}</AuthProvider>;
  }

  if (pathname === "/onboarding") {
    return (
      <AuthProvider>
        <LocationProvider>{children}</LocationProvider>
      </AuthProvider>
    );
  }

  const isProduct =
    pathname === "/profile" ||
    pathname === "/my-activity" ||
    pathname === "/discover" ||
    pathname === "/play-calls" ||
    pathname.startsWith("/user/");

  if (isProduct) {
    return (
      <AuthProvider>
        <LocationProvider>
          <div className="product-page">
            <Header />
            {children}
          </div>
        </LocationProvider>
      </AuthProvider>
    );
  }

  // Marketing + listing pages share Header signed-in state (AuthProvider) and
  // location prefs (LocationProvider). Cities fetch is public and cheap; profile
  // fetch only runs when a Firebase session exists.
  return (
    <AuthProvider>
      <LocationProvider>
        <Header />
        {children}
        <Footer />
      </LocationProvider>
    </AuthProvider>
  );
}
