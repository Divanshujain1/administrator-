import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithCustomToken,
  signOut,
  onAuthStateChanged,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

const API_BASE = "http://localhost:5001";

const qs = (id) => document.getElementById(id);

const apiStatus = qs("apiStatus");
const authCard = qs("authCard");
const profileCard = qs("profileCard");
const authForm = qs("authForm");
const profileForm = qs("profileForm");
const authMessage = qs("authMessage");
const profileMessage = qs("profileMessage");
const submitBtn = qs("submitBtn");
const usePhone = qs("usePhone");

let auth = null;
let mode = "login";
let ready = false;

const setStatus = (ok, text) => {
  apiStatus.className = `auth-status ${ok ? "ok" : "bad"}`;
  apiStatus.querySelector("span").textContent = text;
};

const setMessage = (el, text, kind = "") => {
  el.className = `auth-message ${kind}`;
  el.textContent = text || "";
};

const api = async (path, { method = "GET", body, token } = {}) => {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    const error = new Error(payload.error || `Request failed (${res.status})`);
    error.status = res.status;
    error.payload = payload;
    throw error;
  }
  return payload;
};

const getToken = async () => {
  const user = auth?.currentUser;
  if (!user) return null;
  return user.getIdToken();
};

const syncUser = async (firebaseUser, extra = {}) => {
  const token = await firebaseUser.getIdToken();
  return api("/api/v1/auth/sync", {
    method: "POST",
    token,
    body: {
      email: firebaseUser.email || extra.email || "",
      displayName: firebaseUser.displayName || "",
      photoURL: firebaseUser.photoURL || "",
      provider: extra.provider || "email",
    },
  });
};

const fillProfile = (profile = {}, stats = {}) => {
  const name = [profile.firstName, profile.lastName].filter(Boolean).join(" ") || profile.displayName || "Player";
  qs("profileName").textContent = name;
  qs("profileMeta").textContent = [profile.email, profile.city, profile.skillLevel].filter(Boolean).join(" · ");
  qs("firstName").value = profile.firstName || "";
  qs("lastName").value = profile.lastName || "";
  qs("city").value = profile.city || "";
  qs("skillLevel").value = profile.skillLevel || "";
  qs("bio").value = profile.bio || "";
  qs("statMatches").textContent = stats.matchesPlayed ?? "—";
  qs("statReliability").textContent =
    stats.reliabilityScore == null ? "—" : `${Math.round(Number(stats.reliabilityScore))}%`;
  qs("statGroups").textContent = stats.groupsCount ?? "—";
  qs("rawJson").textContent = JSON.stringify({ profile, stats }, null, 2);
};

const showSession = async () => {
  const token = await getToken();
  const [{ profile }, stats] = await Promise.all([
    api("/api/v1/profile/me", { token }),
    api("/api/v1/profile/me/stats", { token }).catch(() => ({})),
  ]);
  fillProfile(profile, stats);
  authCard.classList.add("hidden");
  profileCard.classList.remove("hidden");
};

const showAuth = () => {
  profileCard.classList.add("hidden");
  authCard.classList.remove("hidden");
};

const setMode = (next) => {
  mode = next;
  document.querySelectorAll(".auth-tabs button").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.mode === next);
  });
  submitBtn.textContent = next === "register" ? "Create account" : "Log in";
  qs("usePhoneWrap").classList.toggle("hidden", next !== "login");
  if (next !== "login") usePhone.checked = false;
  togglePhoneFields();
};

const togglePhoneFields = () => {
  const phoneLogin = mode === "login" && usePhone.checked;
  qs("phoneField").classList.toggle("hidden", !phoneLogin);
  qs("emailField").classList.toggle("hidden", phoneLogin);
  qs("email").required = !phoneLogin;
  qs("phone").required = phoneLogin;
};

document.querySelectorAll(".auth-tabs button").forEach((btn) => {
  btn.addEventListener("click", () => setMode(btn.dataset.mode));
});
usePhone.addEventListener("change", togglePhoneFields);

authForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!ready || !auth) {
    setMessage(authMessage, "API / Firebase is not ready.", "error");
    return;
  }

  submitBtn.disabled = true;
  setMessage(authMessage, "Working…");

  try {
    const password = qs("password").value;
    if (mode === "register") {
      const email = qs("email").value.trim();
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await syncUser(cred.user, { provider: "email" });
    } else if (usePhone.checked) {
      const phone = qs("phone").value.trim();
      const { customToken } = await api("/api/v1/auth/login-phone", {
        method: "POST",
        body: { phone, password },
      });
      const cred = await signInWithCustomToken(auth, customToken);
      await syncUser(cred.user, { provider: "email" });
    } else {
      const email = qs("email").value.trim();
      const cred = await signInWithEmailAndPassword(auth, email, password);
      await syncUser(cred.user, { provider: "email" });
    }
    await showSession();
    setMessage(profileMessage, "Signed in.", "ok");
  } catch (err) {
    setMessage(authMessage, err.message || "Login failed.", "error");
  } finally {
    submitBtn.disabled = false;
  }
});

profileForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  setMessage(profileMessage, "Saving…");
  try {
    const token = await getToken();
    const skillLevel = qs("skillLevel").value;
    await api("/api/v1/profile/me", {
      method: "PUT",
      token,
      body: {
        firstName: qs("firstName").value.trim(),
        lastName: qs("lastName").value.trim(),
        city: qs("city").value.trim(),
        bio: qs("bio").value.trim(),
        ...(skillLevel ? { skillLevel } : {}),
      },
    });
    await showSession();
    setMessage(profileMessage, "Profile saved.", "ok");
  } catch (err) {
    setMessage(profileMessage, err.message || "Could not save profile.", "error");
  }
});

qs("logoutBtn").addEventListener("click", async () => {
  if (auth) await signOut(auth);
  showAuth();
  setMessage(authMessage, "Logged out.", "ok");
});

const FB_STORAGE_KEY = "pacee-test-firebase";

const checkApi = async () => {
  const res = await fetch(`${API_BASE}/`);
  const payload = await res.json().catch(() => ({}));
  if (payload?.liveness?.status === "alive") {
    const db = payload.database?.status === "connected" ? "DB connected" : "API up, database disconnected";
    return { ok: true, text: db, dbReady: payload.database?.status === "connected" };
  }
  throw new Error("Backend is not running on localhost:5000");
};

const loadFirebaseConfig = async () => {
  try {
    return await api("/api/v1/auth/client-config");
  } catch {
    const saved = JSON.parse(localStorage.getItem(FB_STORAGE_KEY) || "null");
    if (saved?.apiKey && saved?.projectId) {
      return {
        apiKey: saved.apiKey,
        projectId: saved.projectId,
        authDomain: `${saved.projectId}.firebaseapp.com`,
      };
    }
    return null;
  }
};

const startFirebase = (config) => {
  const app = initializeApp({
    apiKey: config.apiKey,
    authDomain: config.authDomain || `${config.projectId}.firebaseapp.com`,
    projectId: config.projectId,
  });
  auth = getAuth(app);
  ready = true;

  onAuthStateChanged(auth, async (user) => {
    if (!user) {
      showAuth();
      return;
    }
    try {
      await syncUser(user);
      await showSession();
    } catch (err) {
      showAuth();
      setMessage(authMessage, err.message || "Session sync failed.", "error");
    }
  });
};

qs("firebaseSetup").addEventListener("submit", (event) => {
  event.preventDefault();
  const apiKey = qs("fbApiKey").value.trim();
  const projectId = qs("fbProjectId").value.trim();
  if (!apiKey || !projectId) {
    setMessage(authMessage, "Both Firebase fields are required.", "error");
    return;
  }
  localStorage.setItem(FB_STORAGE_KEY, JSON.stringify({ apiKey, projectId }));
  qs("firebaseSetup").classList.add("hidden");
  startFirebase({ apiKey, projectId, authDomain: `${projectId}.firebaseapp.com` });
  setStatus(true, "Using local Firebase web config");
});

const boot = async () => {
  qs("apiHint").textContent = `API: ${API_BASE}`;

  let health;
  try {
    health = await checkApi();
  } catch {
    setStatus(false, "Backend is not running on localhost:5000");
    return;
  }

  const config = await loadFirebaseConfig();
  if (!config) {
    setStatus(health.ok, `${health.text}. Firebase web config missing.`);
    qs("firebaseSetup").classList.remove("hidden");
    return;
  }

  startFirebase(config);
  setStatus(true, health.dbReady ? "Backend + Firebase ready" : "Firebase ready. Database is still disconnected.");
};

boot();
