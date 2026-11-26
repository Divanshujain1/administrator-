"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[pacee-next]", error);
  }, [error]);

  return (
    <main className="container" style={{ padding: "72px 20px", maxWidth: 520 }}>
      <h1 style={{ fontSize: 28, marginBottom: 12 }}>Something went wrong</h1>
      <p style={{ color: "var(--muted)", marginBottom: 24 }}>
        This page hit an unexpected error. You can try again or go back home — your account data is
        safe.
      </p>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <button type="button" className="btn primary" onClick={() => reset()}>
          Try again
        </button>
        <Link className="btn" href="/">
          Home
        </Link>
      </div>
    </main>
  );
}
