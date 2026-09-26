import AppShell from "@/components/shell/AppShell";
import { VenueProvider } from "@/components/operate/VenueContext";
import { QuickBookingProvider } from "@/components/bookings/QuickBookingContext";

export default function AppShellLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <VenueProvider>
      <QuickBookingProvider>
        <AppShell>{children}</AppShell>
      </QuickBookingProvider>
    </VenueProvider>
  );
}
