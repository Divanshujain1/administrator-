"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { AuthProvider } from "@/components/AuthProvider";
import { LocationProvider } from "@/components/LocationProvider";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import MobileBottomNav from "@/components/MobileBottomNav";
import { MotionPage, MotionProvider } from "@/components/MotionPrimitives";
import ScrollToTopButton from "@/components/ScrollToTopButton";
import SplashScreen from "@/components/SplashScreen";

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
    return (
      <MotionProvider>
        <AuthProvider>
          <PageContent>
            <MotionPage routeKey={pathname}>{children}</MotionPage>
          </PageContent>
        </AuthProvider>
      </MotionProvider>
    );
  }

  if (pathname === "/onboarding") {
    return (
      <MotionProvider>
        <AuthProvider>
          <LocationProvider>
            <PageContent>
              <MotionPage routeKey={pathname}>{children}</MotionPage>
            </PageContent>
          </LocationProvider>
        </AuthProvider>
      </MotionProvider>
    );
  }

  const isProduct =
    pathname === "/profile" ||
    pathname === "/discover" ||
    pathname === "/play-calls" ||
    pathname.startsWith("/user/");

  if (isProduct) {
    return (
      <MotionProvider>
        <AuthProvider>
          <LocationProvider>
            <div className="product-page">
              <a className="skip-link" href="#main-content">Skip to main content</a>
              <Header />
              <div id="main-content" tabIndex={-1}>
                <MotionPage routeKey={pathname}>{children}</MotionPage>
              </div>
              <Footer />
              <ScrollToTopButton />
              <MobileBottomNav />
            </div>
          </LocationProvider>
        </AuthProvider>
      </MotionProvider>
    );
  }

  // Marketing + listing pages share Header signed-in state (AuthProvider) and
  // location prefs (LocationProvider). Cities fetch is public and cheap; profile
  // fetch only runs when a Firebase session exists.
  return (
    <MotionProvider>
      <SplashScreen />
      <AuthProvider>
        <LocationProvider>
          <a className="skip-link" href="#main-content">Skip to main content</a>
          <Header />
          <div id="main-content" tabIndex={-1}>
            <MotionPage routeKey={pathname}>{children}</MotionPage>
          </div>
          <Footer />
          <ScrollToTopButton />
          <MobileBottomNav />
        </LocationProvider>
      </AuthProvider>
    </MotionProvider>
  );
}
