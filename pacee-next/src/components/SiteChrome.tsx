"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { AuthProvider } from "@/components/AuthProvider";
import { LocationProvider } from "@/components/LocationProvider";
import Footer from "@/components/Footer";
import Header from "@/components/Header";

function PageContent({ children }: { children: ReactNode }) {
  return (
    <>
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <div id="main-content" tabIndex={-1}>
        {children}
      </div>
    </>
  );
}

export default function SiteChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/signin") {
    return <AuthProvider><PageContent>{children}</PageContent></AuthProvider>;
  }

  if (pathname === "/onboarding") {
    return (
      <AuthProvider>
        <LocationProvider><PageContent>{children}</PageContent></LocationProvider>
      </AuthProvider>
    );
  }

  const isProduct =
    pathname === "/profile" ||
    pathname === "/discover" ||
    pathname === "/play-calls" ||
    pathname.startsWith("/user/");

  if (isProduct) {
    return (
      <AuthProvider>
        <LocationProvider>
          <div className="product-page">
            <a className="skip-link" href="#main-content">Skip to main content</a>
            <Header />
            <div id="main-content" tabIndex={-1}>{children}</div>
            <Footer />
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
        <a className="skip-link" href="#main-content">Skip to main content</a>
        <Header />
        <div id="main-content" tabIndex={-1}>{children}</div>
        <Footer />
      </LocationProvider>
    </AuthProvider>
  );
}
