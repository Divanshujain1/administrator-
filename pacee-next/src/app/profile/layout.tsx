import type { Metadata } from "next";
import "@/styles/profile.css";

export const metadata: Metadata = {
  title: "My Profile — PACEE",
  description: "Your PACEE sports profile.",
};

export default function ProfileLayout({ children }: { children: React.ReactNode }) {
  return children;
}
