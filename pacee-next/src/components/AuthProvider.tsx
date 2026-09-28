"use client";

import { onAuthStateChanged, type User } from "firebase/auth";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { ApiError } from "@/lib/api";
import { authMessage } from "@/lib/auth";
import { getFirebaseClient } from "@/lib/firebase";
import { fetchMyProfile, type Profile } from "@/lib/profile";

type AuthContextValue = {
  ready: boolean;
  user: User | null;
  token: string | null;
  profile: Profile | null;
  profileError: string | null;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  useEffect(() => {
    let unsub = () => {};
    let cancelled = false;

    void (async () => {
      try {
        const { auth } = await getFirebaseClient();
        if (cancelled) return;

        unsub = onAuthStateChanged(auth, (next) => {
          void (async () => {
            if (!next) {
              setUser(null);
              setToken(null);
              setProfile(null);
              setProfileError(null);
              setReady(true);
              return;
            }

            setUser(next);
            try {
              const idToken = await next.getIdToken();
              setToken(idToken);
              const data = await fetchMyProfile(idToken);
              setProfile(data.profile);
              setProfileError(null);
            } catch (err) {
              if (err instanceof ApiError && err.status === 401) {
                setUser(null);
                setToken(null);
                setProfile(null);
                setProfileError(null);
              } else {
                setProfile(null);
                setProfileError(authMessage(err));
              }
            } finally {
              setReady(true);
            }
          })();
        });
      } catch (err) {
        if (!cancelled) {
          setProfileError(authMessage(err));
          setReady(true);
        }
      }
    })();

    return () => {
      cancelled = true;
      unsub();
    };
  }, []);

  return (
    <AuthContext.Provider value={{ ready, user, token, profile, profileError }}>{children}</AuthContext.Provider>
  );
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used within AuthProvider");
  return value;
}

export function useAuthOptional() {
  return useContext(AuthContext);
}
