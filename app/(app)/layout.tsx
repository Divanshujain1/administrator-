import AppSidebar from "@/components/shell/AppSidebar";
import { VenueProvider } from "@/components/operate/VenueContext";

export default function AppShellLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <VenueProvider>
      <div className="min-h-screen bg-[#0a0a0a] text-[#f0ece4]">
        <AppSidebar />
        <main className="min-h-screen min-w-0 pl-[270px] max-[900px]:pl-0 max-[900px]:pt-16">
          <div className="mx-auto max-w-[1700px] px-[26px] py-[26px]">{children}</div>
        </main>
      </div>
    </VenueProvider>
  );
}
