"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { AuthProvider } from "@/components/AuthProvider";
import Footer from "@/components/Footer";
import Header from "@/components/Header";

export default function SiteChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/signin") {
    return children;
  }

  if (pathname === "/profile") {
    return (
      <AuthProvider>
        <div className="product-page">
          <Header />
          {children}
        </div>
      </AuthProvider>
    );
  }

  return (
    <>
      <Header />
      {children}
      <Footer />
    </>
  );
}
