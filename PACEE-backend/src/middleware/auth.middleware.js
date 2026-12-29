import { isFirebaseVerificationUnavailable, verifyFirebaseIdToken } from "../config/firebase-admin.js";
import { getUserIdByFirebaseUid } from "../services/auth.service.js";
import { sql } from "../config/db.js";

/**
 * Firebase authentication middleware.
 * Verifies Bearer token and attaches user info to request.
 *
 * Sets: req.firebaseUid, req.firebaseEmail, req.userId (UUID from users table)
 */
export const createRequireAuth = ({
  verifyToken = verifyFirebaseIdToken,
  findUserId = getUserIdByFirebaseUid,
  logger = console.error,
} = {}) => async (req, res, next) => {
  const authHeader = req.headers.authorization || "";

  if (!authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Missing or invalid authorization header" });
  }

  const token = authHeader.slice(7);

  let decoded;
  try {
    decoded = await verifyToken(token);
  } catch (err) {
    if (err?.message === "Firebase Admin is not configured") {
      logger("Firebase Admin is not configured");
      return res.status(503).json({ error: "Authentication service unavailable" });
    }
    if (isFirebaseVerificationUnavailable(err)) {
      logger("Firebase token verification service is unavailable");
      return res.status(503).json({ error: "Authentication service unavailable" });
    }
    return res.status(401).json({ error: "Invalid or expired token" });
  }

  let userId;
  try {
    userId = await findUserId(decoded.uid);
  } catch {
    logger("Auth database lookup failed");
    return res.status(503).json({ error: "Database unavailable" });
  }
  if (!userId) return res.status(403).json({ error: "PACEE account not found. Please sign up." });

  req.firebaseUid = decoded.uid;
  req.firebaseEmail = decoded.email || null;
  req.userId = userId;
  return next();
};

export const requireAuth = createRequireAuth();

/**
 * Requires the authenticated user to have role 'admin'. Runs AFTER requireAuth
 * (needs req.userId). 403s otherwise.
 */
export const requireAdmin = async (req, res, next) => {
  try {
    const rows = await sql`SELECT role FROM users WHERE id = ${req.userId} LIMIT 1`;
    if (rows[0]?.role !== "admin") {
      return res.status(403).json({ error: "Admin access required" });
    }
    return next();
  } catch (err) {
    console.error("requireAdmin error:", err.message);
    return res.status(500).json({ error: "Authorization check failed" });
  }
};

/**
 * Optional Firebase authentication.
 * Allows anonymous requests, but attaches user info when a valid
 * Bearer token is supplied.
 */
export const optionalAuth = async (req, res, next) => {
  const authHeader = req.headers.authorization || "";

  if (!authHeader.startsWith("Bearer ")) {
    return next();
  }

  try {
    const decoded = await verifyFirebaseIdToken(authHeader.slice(7));
    const userId = await getUserIdByFirebaseUid(decoded.uid);

    req.firebaseUid = decoded.uid;
    req.firebaseEmail = decoded.email || null;
    req.userId = userId;
  } catch {
    // Optional authentication: continue as anonymous if verification fails.
  }

  return next();
};
