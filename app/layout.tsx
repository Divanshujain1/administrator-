import type { Metadata } from "next";
import { Bricolage_Grotesque, Outfit } from "next/font/google";
import { ThemeProvider } from "@/components/shell/ThemeProvider";
import { AuthProvider } from "@/context/AuthContext";
import { VenueProvider } from "@/components/operate/VenueContext";
import "./globals.css";

/** Display / title face — kept on --font-syne so existing title classes pick it up. */
const display = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-syne",
  weight: ["500", "600", "700", "800"],
});

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  weight: ["300", "400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "VenueOS — Smart Sports Facility & Arena Management",
  description: "All-in-one operating system for sports venues, turfs, and athletic arenas",
};

const themeInitScript = `(function(){try{var t=localStorage.getItem('venueos-theme')||localStorage.getItem('pacee-venue-theme');if(t==='light'){document.documentElement.classList.add('light');document.documentElement.style.colorScheme='light';}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${display.variable} ${outfit.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-full antialiased">
        <ThemeProvider>
          <AuthProvider>
            <VenueProvider>{children}</VenueProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
