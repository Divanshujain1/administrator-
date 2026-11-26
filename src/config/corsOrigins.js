const defaultOrigins = [
  "https://pacee.in",
  "https://www.pacee.in",
  "http://localhost:3000",
  "http://localhost:3001",
  "http://localhost:8081",
  "http://localhost:5500",
  "http://127.0.0.1:5500",
];

// Comma-separated, exact browser origins for staging/Hostinger deployments.
// Reject paths and wildcards so this cannot accidentally become an open CORS policy.
const extraOrigins = (process.env.FRONTEND_ORIGINS || "")
  .split(",")
  .map((value) => value.trim().replace(/\/$/, ""))
  .filter((value) => {
    if (!value) return false;
    try {
      const url = new URL(value);
      return ["http:", "https:"].includes(url.protocol) && url.origin === value;
    } catch {
      return false;
    }
  });

export const ALLOWED_ORIGINS = [...new Set([...defaultOrigins, ...extraOrigins])];

/**
 * Shared origin check for both the REST `cors` middleware and the Socket.IO
 * server. Requests with no Origin header (native/mobile apps, curl,
 * server-to-server) are allowed since browsers are the only clients that
 * send/enforce it. Any request that DOES send an Origin header must match
 * the allowlist exactly.
 */
export const checkOrigin = (origin, callback) => {
  if (!origin || ALLOWED_ORIGINS.includes(origin)) return callback(null, true);
  return callback(new Error("Not allowed by CORS"), false);
};
