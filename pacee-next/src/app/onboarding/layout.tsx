import type { Metadata } from "next";
import "@/styles/onboarding.css";

export const metadata: Metadata = {
  title: "Set up your profile — PACEE",
  description: "Finish your PACEE sports profile.",
};

export default function OnboardingLayout({ children }: { children: React.ReactNode }) {
  return children;
}
