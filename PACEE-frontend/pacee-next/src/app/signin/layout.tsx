import type { Metadata } from "next";
import "@/styles/login.css";

export const metadata: Metadata = {
  title: "Sign in — PACEE",
  description: "Sign in or create your PACEE account.",
};

export default function SigninLayout({ children }: { children: React.ReactNode }) {
  return children;
}
