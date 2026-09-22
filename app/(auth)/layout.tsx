import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sign in — VenueOS",
  description: "Sign in or create your VenueOS account to manage your sports venue.",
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
