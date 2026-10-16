"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  console.error("[pacee-next global]", error);

  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", padding: 48, maxWidth: 480 }}>
        <h1 style={{ fontSize: 24 }}>PACEE couldn’t load</h1>
        <p style={{ color: "#555", marginBottom: 20 }}>
          A critical error occurred. Try reloading the page.
        </p>
        <button
          type="button"
          onClick={() => reset()}
          style={{
            padding: "10px 16px",
            borderRadius: 999,
            border: "1px solid #111",
            background: "#111",
            color: "#fff",
            cursor: "pointer",
          }}
        >
          Reload
        </button>
      </body>
    </html>
  );
}
