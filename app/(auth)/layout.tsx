import type { Metadata } from "next";
import NavbarThemeToggle from "@/components/shell/NavbarThemeToggle";

export const metadata: Metadata = {
  title: "Sign in — VenueOS",
  description: "Sign in or create your VenueOS account to manage your sports venue.",
};

export default function AuthLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="relative min-h-screen bg-black text-cream">
      <div className="absolute top-4 right-4 z-20">
        <NavbarThemeToggle />
      </div>
      {children}
    </div>
  );
}
