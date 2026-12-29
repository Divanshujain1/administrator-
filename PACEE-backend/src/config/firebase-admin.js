import admin from "firebase-admin";
import dotenv from "dotenv";

dotenv.config();

const projectId = process.env.FIREBASE_PROJECT_ID;
const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");
const serviceAccountProject = clientEmail?.match(/@([^.]+)\.iam\.gserviceaccount\.com$/)?.[1];
const projectMatchesServiceAccount = serviceAccountProject === projectId;

if (projectId && clientEmail && !projectMatchesServiceAccount) {
  console.error("Firebase Admin service account does not match FIREBASE_PROJECT_ID");
}

if (!admin.apps.length && projectId && clientEmail && privateKey && projectMatchesServiceAccount) {
  admin.initializeApp({
    credential: admin.credential.cert({
      projectId,
      clientEmail,
      privateKey,
    }),
  });
}

export const isFirebaseAdminConfigured = () => admin.apps.length > 0;

// Firebase Admin verifies ID tokens against Google's public signing keys.
// When fetching those keys fails, the token is unknown rather than invalid;
// let callers return 503 so clients do not discard a valid Firebase session.
export const isFirebaseVerificationUnavailable = (error) => {
  const transientCodes = new Set([
    "EACCES",
    "ECONNREFUSED",
    "ECONNRESET",
    "EHOSTUNREACH",
    "ENETUNREACH",
    "ENOTFOUND",
    "EAI_AGAIN",
    "ETIMEDOUT",
    "UNAVAILABLE",
  ]);
  const pending = [error];
  const seen = new Set();

  while (pending.length) {
    const current = pending.pop();
    if (!current || typeof current !== "object" || seen.has(current)) continue;
    seen.add(current);
    if (transientCodes.has(current.code)) return true;
    if (/error while making request|network request failed|fetch failed/i.test(current.message || "")) {
      return true;
    }
    if (current.cause) pending.push(current.cause);
  }

  return false;
};

export const verifyFirebaseIdToken = async (idToken) => {
  if (!admin.apps.length) {
    throw new Error("Firebase Admin is not configured");
  }

  return admin.auth().verifyIdToken(idToken);
};

/**
 * Mint a Firebase custom token for a uid. The client exchanges it via
 * signInWithCustomToken() to establish a session — used by the phone+password
 * login flow so the backend can authenticate the user without the client ever
 * learning the account's email (prevents email enumeration / PII leakage).
 */
export const createCustomToken = async (uid) => {
  if (!admin.apps.length) {
    throw new Error("Firebase Admin is not configured");
  }

  return admin.auth().createCustomToken(uid);
};

/**
 * Delete a Firebase Auth user outright (Phase P12 — account deletion).
 * Called as the final, best-effort step after the PACEE account itself has
 * already been soft-deleted in our own DB — so even if this call fails
 * (already deleted, transient error), the account is still correctly
 * deactivated at the application layer via users.deleted_at. This step
 * exists to make the underlying login credential itself unusable, not as
 * the sole mechanism blocking access.
 */
export const deleteFirebaseUser = async (uid) => {
  if (!admin.apps.length) {
    throw new Error("Firebase Admin is not configured");
  }

  return admin.auth().deleteUser(uid);
};
