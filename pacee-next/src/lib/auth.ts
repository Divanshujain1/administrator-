import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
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
  return syncWithBackend(cred.user, { provider: "email" });
}

export async function loginWithPhone(phone: string, password: string) {
  const { customToken } = await api<{ customToken: string }>("/api/v1/auth/login-phone", {
    method: "POST",
    body: { phone, password },
  });
  const { auth } = await getFirebaseClient();
  const cred = await signInWithCustomToken(auth, customToken);
  return syncWithBackend(cred.user, { provider: "email" });
}

export async function loginWithGoogle() {
  const { auth, googleProvider } = await getFirebaseClient();
  const cred = await signInWithPopup(auth, googleProvider);
  return syncWithBackend(cred.user, { provider: "google" });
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
  return user.getIdToken();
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

export function authMessage(err: unknown) {
  if (err instanceof ApiError) return err.message;

  const code = typeof err === "object" && err && "code" in err ? String((err as { code: string }).code) : "";
  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Invalid email or password.";
    case "auth/email-already-in-use":
      return "This email is already registered. Please sign in instead.";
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
