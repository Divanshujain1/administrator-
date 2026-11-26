import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, type Auth } from "firebase/auth";
import { api } from "@/lib/api";

type ClientConfig = {
  apiKey: string;
  projectId: string;
  authDomain: string;
  appId?: string;
  storageBucket?: string;
  messagingSenderId?: string;
  measurementId?: string;
};

type FirebaseClient = {
  app: FirebaseApp;
  auth: Auth;
  googleProvider: GoogleAuthProvider;
};

let cached: FirebaseClient | null = null;
let configPromise: Promise<ClientConfig> | null = null;

function loadConfig() {
  if (!configPromise) {
    configPromise = api<ClientConfig>("/api/v1/auth/client-config");
  }
  return configPromise;
}

export async function getFirebaseClient() {
  if (typeof window === "undefined") {
    throw new Error("Firebase client can only be initialized in the browser.");
  }

  if (cached) return cached;

  const config = await loadConfig();
  const app = getApps().length
    ? getApp()
    : initializeApp({
        apiKey: config.apiKey,
        authDomain: config.authDomain,
        projectId: config.projectId,
        appId: config.appId,
        storageBucket: config.storageBucket,
        messagingSenderId: config.messagingSenderId,
        measurementId: config.measurementId,
      });

  const googleProvider = new GoogleAuthProvider();
  googleProvider.setCustomParameters({ prompt: "select_account" });

  cached = { app, auth: getAuth(app), googleProvider };
  return cached;
}
