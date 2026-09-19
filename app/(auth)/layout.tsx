import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sign in — PACEE VenueOS",
  description: "Sign in or create your PACEE VenueOS account to manage your sports venue.",
};

export default function AuthLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <>{children}</>;
}
