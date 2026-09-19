import AppShell from "@/components/shell/AppShell";
import { VenueProvider } from "@/components/operate/VenueContext";

export default function AppShellLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <VenueProvider>
      <AppShell>{children}</AppShell>
    </VenueProvider>
  );
}
