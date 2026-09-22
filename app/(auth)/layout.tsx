import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sign in — PACEE VenueOS",
  description: "Sign in or create your PACEE VenueOS account to manage your sports venue.",
};

export default function AuthLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div data-theme-lock="dark" className="min-h-screen bg-black text-cream">
      {children}
    </div>
  );
}
