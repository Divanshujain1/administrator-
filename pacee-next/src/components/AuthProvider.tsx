"use client";

import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { ApiError, setUnauthorizedHandler } from "@/lib/api";
import { authMessage } from "@/lib/auth";
import { getFirebaseClient } from "@/lib/firebase";
import { fetchMyProfile, type Profile } from "@/lib/profile";

type AuthContextValue = {
  ready: boolean;
  user: User | null;
  token: string | null;
  profile: Profile | null;
  profileError: string | null;
  refreshProfile: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const clearingRef = useRef(false);
  const authRequestIdRef = useRef(0);

  const clearSession = useCallback(async (alsoFirebaseSignOut: boolean) => {
    if (clearingRef.current) return;
    clearingRef.current = true;
    try {
      setUser(null);
      setToken(null);
      setProfile(null);
      setProfileError(null);
      if (alsoFirebaseSignOut) {
        try {
          const { auth } = await getFirebaseClient();
          await signOut(auth);
        } catch {
          // ignore sign-out failures; local state already cleared
        }
      }
    } finally {
      clearingRef.current = false;
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    const { auth } = await getFirebaseClient();
    const current = auth.currentUser;
    if (!current) return;
    const userId = current.uid;
    const idToken = await current.getIdToken();
    const data = await fetchMyProfile(idToken);
    if (auth.currentUser?.uid !== userId) return;
    setToken(idToken);
    setProfile(data.profile);
    setProfileError(null);
  }, []);

  // Any api()/apiForm() 401 clears the session (not only profile fetch).
  useEffect(() => {
    setUnauthorizedHandler(() => {
      void clearSession(true);
    });
    return () => setUnauthorizedHandler(null);
  }, [clearSession]);

  useEffect(() => {
    let unsub = () => {};
    let cancelled = false;

    void (async () => {
      try {
        const { auth } = await getFirebaseClient();
        if (cancelled) return;

        unsub = onAuthStateChanged(auth, (next) => {
          const requestId = ++authRequestIdRef.current;
          setReady(false);

          void (async () => {
            if (!next) {
              if (requestId !== authRequestIdRef.current) return;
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
              if (requestId !== authRequestIdRef.current) return;
              setToken(idToken);
              const data = await fetchMyProfile(idToken);
              if (requestId !== authRequestIdRef.current) return;
              setProfile(data.profile);
              setProfileError(null);
            } catch (err) {
              if (requestId !== authRequestIdRef.current) return;
              if (err instanceof ApiError && err.status === 401) {
                // Handler may also fire; clearSession is idempotent via clearingRef.
                await clearSession(true);
              } else {
                setProfile(null);
                setProfileError(authMessage(err));
              }
            } finally {
              if (requestId === authRequestIdRef.current) setReady(true);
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
      authRequestIdRef.current += 1;
      unsub();
    };
  }, [clearSession]);

  return (
    <AuthContext.Provider value={{ ready, user, token, profile, profileError, refreshProfile }}>
      {children}
    </AuthContext.Provider>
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
