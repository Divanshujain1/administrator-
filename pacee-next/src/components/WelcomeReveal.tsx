"use client";

import { useLayoutEffect } from "react";

export const WELCOME_KEY = "pacee-welcome";

export default function WelcomeReveal() {
  useLayoutEffect(() => {
    if (window.sessionStorage.getItem(WELCOME_KEY) !== "1") return;
    window.sessionStorage.removeItem(WELCOME_KEY);
    document.documentElement.classList.add("pacee-welcome");
    const timer = window.setTimeout(() => document.documentElement.classList.remove("pacee-welcome"), 2800);
    return () => window.clearTimeout(timer);
  }, []);

  return null;
}
