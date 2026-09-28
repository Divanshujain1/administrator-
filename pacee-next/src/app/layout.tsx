import type { Metadata } from "next";
import SiteChrome from "@/components/SiteChrome";
import "@/styles/globals.css";

export const metadata: Metadata = {
  title: "PACEE — Never Play Alone Again",
  description: "Find players, games, venues and sports communities around you with PACEE.",
  icons: { icon: "/assets/favicon.png" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <SiteChrome>{children}</SiteChrome>
      </body>
    </html>
  );
}
