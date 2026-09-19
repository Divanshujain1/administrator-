"use client";

import { useTheme } from "@/components/shell/ThemeProvider";

type ThemeToggleProps = {
  collapsed?: boolean;
};

export default function ThemeToggle({ collapsed = false }: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme();
  const isLight = theme === "light";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      title={isLight ? "Switch to dark mode" : "Switch to light mode"}
      aria-label={isLight ? "Switch to dark mode" : "Switch to light mode"}
      className={[
        "rounded-lg border border-border bg-dark2 text-cream transition-colors hover:border-orange/40 hover:text-orange",
        collapsed
          ? "mx-auto flex h-9 w-9 items-center justify-center text-sm max-[900px]:mx-0 max-[900px]:h-auto max-[900px]:w-full max-[900px]:gap-2 max-[900px]:px-3 max-[900px]:py-2 max-[900px]:text-xs"
          : "flex w-full items-center justify-center gap-2 px-3 py-2 text-xs font-semibold tracking-wide uppercase",
      ].join(" ")}
    >
      <span aria-hidden className="text-sm leading-none">
        {isLight ? "☾" : "☀"}
      </span>
      <span className={collapsed ? "hidden max-[900px]:inline" : "inline"}>
        {isLight ? "Dark mode" : "Light mode"}
      </span>
    </button>
  );
}
