const STATIC_ORIGINS = [
  "https://pacee.in",
  "https://www.pacee.in",
  "http://localhost:3000",
  "http://localhost:3001",
  "http://localhost:8081",
  "http://localhost:5500",
  "http://127.0.0.1:5500",
];

function originsFromEnv() {
  const fromList = (process.env.CORS_ORIGINS || "")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);
  const single = process.env.FRONTEND_ORIGIN?.trim();
  return single ? [single, ...fromList] : fromList;
}

/** Deduped allowlist: static demo origins + FRONTEND_ORIGIN + CORS_ORIGINS. */
export function getAllowedOrigins() {
  return [...new Set([...STATIC_ORIGINS, ...originsFromEnv()])];
}

/** Snapshot for introspection; prefer getAllowedOrigins() after env is loaded. */
export const ALLOWED_ORIGINS = getAllowedOrigins();

/**
 * Shared origin check for both the REST `cors` middleware and the Socket.IO
 * server. Requests with no Origin header (native/mobile apps, curl,
 * server-to-server) are allowed since browsers are the only clients that
 * send/enforce it. Any request that DOES send an Origin header must match
 * the allowlist exactly.
 */
export const checkOrigin = (origin, callback) => {
  if (!origin || getAllowedOrigins().includes(origin)) return callback(null, true);
  return callback(new Error("Not allowed by CORS"), false);
};
