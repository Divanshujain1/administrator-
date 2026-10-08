"use client";

import AppShell from "@/components/shell/AppShell";
import { QuickBookingProvider } from "@/components/bookings/QuickBookingContext";
import AuthGuard from "@/components/auth/AuthGuard";

export default function AppShellLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <AuthGuard>
      <QuickBookingProvider>
        <AppShell>{children}</AppShell>
      </QuickBookingProvider>
    </AuthGuard>
  );
}
