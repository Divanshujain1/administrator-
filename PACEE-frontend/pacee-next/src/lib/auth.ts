import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  getAdditionalUserInfo,
  linkWithCredential,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithCustomToken,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from "firebase/auth";
import { api, ApiError } from "@/lib/api";
import { getFirebaseClient } from "@/lib/firebase";

export type SyncResult = {
  user: {
    id: string;
    email?: string | null;
    displayName?: string | null;
    onboardingStep?: number;
  };
  isNewUser: boolean;
};

async function syncWithBackend(firebaseUser: User, extra: Record<string, unknown> = {}) {
  const token = await firebaseUser.getIdToken();
  return api<SyncResult>("/api/v1/auth/sync", {
    method: "POST",
    token,
    body: {
      email: firebaseUser.email || extra.email || "",
      displayName: firebaseUser.displayName || "",
      photoURL: firebaseUser.photoURL || "",
      ...extra,
    },
  });
}

export async function loginWithEmail(email: string, password: string) {
  const { auth } = await getFirebaseClient();
  const cred = await signInWithEmailAndPassword(auth, email, password);
  try {
    return await syncWithBackend(cred.user, { provider: "email", requireExisting: true });
  } catch (err) {
    await signOut(auth).catch(() => undefined);
    throw err;
  }
}

export async function loginWithPhone(phone: string, password: string) {
  const { customToken } = await api<{ customToken: string }>("/api/v1/auth/login-phone", {
    method: "POST",
    body: { phone, password },
  });
  const { auth } = await getFirebaseClient();
  const cred = await signInWithCustomToken(auth, customToken);
  try {
    return await syncWithBackend(cred.user, { provider: "email", requireExisting: true });
  } catch (err) {
    await signOut(auth).catch(() => undefined);
    throw err;
  }
}

/** Thrown when Google is used on Sign in for an email that has no PACEE account yet. */
export const ACCOUNT_DOES_NOT_EXIST_CODE = "ACCOUNT_DOES_NOT_EXIST";

export const ACCOUNT_DOES_NOT_EXIST_MESSAGE =
  "No PACEE account was found for the given gmail.";

export async function loginWithGoogle(options: { allowCreate?: boolean } = {}) {
  const allowCreate = options.allowCreate === true;
  const { auth, googleProvider } = await getFirebaseClient();
  const cred = await signInWithPopup(auth, googleProvider);
  const isNewFirebaseUser = getAdditionalUserInfo(cred)?.isNewUser === true;

  // Sign-in tab must not auto-create accounts via Google.
  if (!allowCreate && isNewFirebaseUser) {
    try {
      await cred.user.delete();
    } catch {
      await signOut(auth).catch(() => undefined);
    }
    const err = new Error(ACCOUNT_DOES_NOT_EXIST_MESSAGE) as Error & { code: string };
    err.code = ACCOUNT_DOES_NOT_EXIST_CODE;
    throw err;
  }

  try {
    return await syncWithBackend(cred.user, {
      provider: "google",
      requireExisting: !allowCreate,
    });
  } catch (err) {
    await signOut(auth).catch(() => undefined);
    if (!allowCreate && err instanceof ApiError && err.status === 404) {
      const missing = new Error(ACCOUNT_DOES_NOT_EXIST_MESSAGE) as Error & { code: string };
      missing.code = ACCOUNT_DOES_NOT_EXIST_CODE;
      throw missing;
    }
    throw err;
  }
}

export async function registerWithEmail(email: string, password: string) {
  const { auth } = await getFirebaseClient();
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  return syncWithBackend(cred.user, { provider: "email" });
}

export async function resetPassword(email: string) {
  const { auth } = await getFirebaseClient();
  try {
    await sendPasswordResetEmail(auth, email);
  } catch (err) {
    const code = typeof err === "object" && err && "code" in err ? String((err as { code: string }).code) : "";
    if (code === "auth/user-not-found") return;
    throw err;
  }
}

export async function finishSignupProfile(input: { firstName: string; phone: string }) {
  const { auth } = await getFirebaseClient();
  const user = auth.currentUser;
  if (!user) throw new Error("Not signed in.");
  const token = await user.getIdToken();

  await api("/api/v1/auth/save-phone", {
    method: "POST",
    token,
    body: { phone: input.phone },
  });

  await api("/api/v1/profile/me", {
    method: "PUT",
    token,
    body: {
      firstName: input.firstName,
    },
  });
}

export async function waitForAuthUser(): Promise<User | null> {
  const { auth } = await getFirebaseClient();
  if (auth.currentUser) return auth.currentUser;
  return new Promise((resolve) => {
    const unsub = onAuthStateChanged(auth, (user) => {
      unsub();
      resolve(user);
    });
  });
}

export async function getAuthToken(): Promise<string | null> {
  const user = await waitForAuthUser();

  if (!user) return null;

  // Force Firebase to refresh an expired or stale ID token.
  return user.getIdToken(true);
}
export function isGoogleOnlyUser(user: User | null) {
  const providers = user?.providerData?.map((item) => item.providerId) || [];
  return providers.includes("google.com") && !providers.includes("password");
}

export async function setPasswordForGoogleUser(password: string) {
  const { auth } = await getFirebaseClient();
  const user = auth.currentUser;
  if (!user) throw new Error("No authenticated user.");
  if (!user.email) throw new Error("This Google account has no email to attach a password to.");
  const credential = EmailAuthProvider.credential(user.email, password);
  try {
    await linkWithCredential(user, credential);
  } catch (err) {
    const code = typeof err === "object" && err && "code" in err ? String((err as { code: string }).code) : "";
    if (code !== "auth/provider-already-linked") throw err;
  }
  await user.reload();
}

export function needsOnboarding(step?: number | null) {
  return (step ?? 0) < 9;
}

export async function logout() {
  const { auth } = await getFirebaseClient();
  await signOut(auth);
}

export function mapSkillLevel(label: string): "beginner" | "intermediate" | "advanced" {
  const key = label.toLowerCase();
  if (key === "beginner" || key === "intermediate" || key === "advanced") return key;
  return "advanced";
}

export function looksLikeEmail(value: string) {
  return value.includes("@");
}

export const EMAIL_ALREADY_EXISTS_MESSAGE =
  "An account with this email already exists. Please log in instead.";

export const PHONE_ALREADY_EXISTS_MESSAGE =
  "An account with this phone number already exists. Please log in instead.";

export function authErrorCode(err: unknown): string {
  if (typeof err === "object" && err && "code" in err) {
    return String((err as { code: string }).code);
  }
  return "";
}

/** Firebase email/provider conflicts that mean an account already exists. */
export function isDuplicateEmailAuthError(err: unknown): boolean {
  const code = authErrorCode(err);
  return (
    code === "auth/email-already-in-use" ||
    code === "auth/account-exists-with-different-credential" ||
    code === "auth/credential-already-in-use"
  );
}

/** Backend save-phone / check-phone style conflicts (no private enumeration beyond existing API). */
export function isDuplicatePhoneError(err: unknown): boolean {
  if (!(err instanceof ApiError)) return false;
  if (err.status === 409) return true;
  const message = err.message.toLowerCase();
  return message.includes("phone") && (message.includes("already") || message.includes("registered"));
}

/** Uses the existing public POST /api/v1/auth/check-phone endpoint. */
export async function checkPhoneExists(phone: string): Promise<boolean> {
  const data = await api<{ exists: boolean }>("/api/v1/auth/check-phone", {
    method: "POST",
    body: { phone },
  });
  return Boolean(data.exists);
}

export function isAccountDoesNotExistError(err: unknown): boolean {
  return authErrorCode(err) === ACCOUNT_DOES_NOT_EXIST_CODE;
}

export function authMessage(err: unknown) {
  if (err instanceof ApiError) {
    if (isDuplicatePhoneError(err)) return PHONE_ALREADY_EXISTS_MESSAGE;
    return err.message;
  }

  const code = authErrorCode(err);
  switch (code) {
    case ACCOUNT_DOES_NOT_EXIST_CODE:
      return ACCOUNT_DOES_NOT_EXIST_MESSAGE;
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Invalid email or password.";
    case "auth/email-already-in-use":
    case "auth/account-exists-with-different-credential":
    case "auth/credential-already-in-use":
      return EMAIL_ALREADY_EXISTS_MESSAGE;
    case "auth/weak-password":
      return "Password should be at least 6 characters.";
    case "auth/invalid-email":
      return "Please enter a valid email address.";
    case "auth/too-many-requests":
      return "Too many attempts. Please wait and try again.";
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return "Google sign-in was cancelled.";
    case "auth/unauthorized-domain":
      return "This domain is not authorized for Google sign-in in Firebase.";
    default:
      return err instanceof Error ? err.message : "Something went wrong.";
  }
}
