"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "@/components/AuthProvider";
import {
  ACCOUNT_DOES_NOT_EXIST_MESSAGE,
  EMAIL_ALREADY_EXISTS_MESSAGE,
  PHONE_ALREADY_EXISTS_MESSAGE,
  authMessage,
  checkPhoneExists,
  finishSignupProfile,
  isAccountDoesNotExistError,
  isDuplicateEmailAuthError,
  isDuplicatePhoneError,
  loginWithEmail,
  loginWithGoogle,
  loginWithPhone,
  logout,
  looksLikeEmail,
  needsOnboarding,
  registerWithEmail,
  resetPassword,
} from "@/lib/auth";

function GoogleMark() {
  return (
    <svg className="google-mark" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.26-2.09 3.55-5.17 3.55-8.65Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.94-2.92l-3.88-3c-1.08.72-2.47 1.15-4.06 1.15-3.12 0-5.77-2.1-6.71-4.94H1.28v3.09A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.29 14.29A7.2 7.2 0 0 1 4.91 12c0-.8.14-1.57.38-2.29V6.62H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.38l4.01-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.45-3.45C17.95 1.19 15.24 0 12 0 7.31 0 3.23 2.69 1.28 6.62l4.01 3.09C6.23 6.85 8.88 4.75 12 4.75Z"
      />
    </svg>
  );
}

export default function SigninPage() {
  const router = useRouter();
  const { ready, user, profile, refreshProfile } = useAuth();
  const [tab, setTab] = useState<"signin" | "signup">("signin");
  const [resetOpen, setResetOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [identity, setIdentity] = useState("");
  const [signupEmail, setSignupEmail] = useState("");
  const [signinMessage, setSigninMessage] = useState({ text: "", kind: "" });
  const [signupMessage, setSignupMessage] = useState({ text: "", kind: "" });
  const [authPrompt, setAuthPrompt] = useState<null | {
    type: "missing" | "exists";
    body: string;
  }>(null);
  /** Prevents the guest guard from racing post-signup navigation (e.g. onboarding). */
  const [suppressGuestRedirect, setSuppressGuestRedirect] = useState(false);

  function postLoginDestination(onboardingStep?: number) {
    if (typeof onboardingStep === "number" && needsOnboarding(onboardingStep)) {
      return "/onboarding";
    }
    const next = new URLSearchParams(window.location.search).get("next");
    if (next && next.startsWith("/") && !next.startsWith("//")) return next;
    return "/profile";
  }

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const nextTab = params.get("tab");
    if (nextTab === "signup" || nextTab === "signin") setTab(nextTab);
    const prompt = params.get("message")?.trim();
    if (prompt) {
      setSigninMessage({ text: prompt, kind: "ok" });
    }
  }, []);

  useEffect(() => {
    if (!ready || !user || busy || suppressGuestRedirect) return;
    router.replace(postLoginDestination(profile?.onboardingStep));
  }, [ready, user, profile, busy, suppressGuestRedirect, router]);

  function showLoginInstead(message: string, emailToPreserve?: string) {
    setSuppressGuestRedirect(false);
    setTab("signin");
    setResetOpen(false);
    setAuthPrompt(null);
    setSignupMessage({ text: "", kind: "" });
    setSigninMessage({ text: message, kind: "error" });
    setIdentity(emailToPreserve ?? "");
    router.replace("/signin?tab=signin");
  }

  function showAccountExistsPrompt(body: string, emailToPreserve?: string) {
    setSuppressGuestRedirect(true);
    setAuthPrompt({ type: "exists", body });
    setSignupMessage({ text: body, kind: "error" });
    if (emailToPreserve) setSignupEmail(emailToPreserve);
  }

  const blockAuthForm = !ready || (Boolean(user) && !busy && !suppressGuestRedirect);

  async function run(
    kind: "signin" | "signup",
    work: () => Promise<{ text: string; destination?: string }>,
  ) {
    setBusy(true);
    const setMessage = kind === "signin" ? setSigninMessage : setSignupMessage;
    setMessage({ text: "Working…", kind: "" });
    try {
      const result = await work();
      setMessage({ text: result.text, kind: "ok" });
      if (result.destination) {
        if (result.destination === "/onboarding") setSuppressGuestRedirect(true);
        router.push(result.destination);
      }
    } catch (err) {
      setMessage({ text: authMessage(err), kind: "error" });
    } finally {
      setBusy(false);
    }
  }

  function onSignin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") || "");
    const nextIdentity = String(form.get("identity") || "").trim();

    void run(
      "signin",
      async () => {
        const result = looksLikeEmail(nextIdentity)
          ? await loginWithEmail(nextIdentity, password)
          : await loginWithPhone(nextIdentity, password);
        if (result.isNewUser || !profile) await refreshProfile();
        return {
          text: result.isNewUser ? "Account created. Signed in to PACEE." : "Signed in to PACEE.",
          destination: postLoginDestination(result.user.onboardingStep),
        };
      },
    );
  }

  function onReset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void run("signin", async () => {
      await resetPassword(String(form.get("resetEmail") || "").trim());
      return { text: "If an account exists for that email, a reset link is on its way." };
    });
  }

  function onSignup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") || "");
    const confirm = String(form.get("confirmPassword") || "");
    const email = String(form.get("email") || "").trim();
    const phone = String(form.get("phone") || "").trim();
    const firstName = String(form.get("firstName") || "").trim();

    if (password !== confirm) {
      setSignupMessage({ text: "Passwords do not match.", kind: "error" });
      return;
    }

    void (async () => {
      setBusy(true);
      setSignupMessage({ text: "Working…", kind: "" });
      try {
        if (await checkPhoneExists(phone)) {
          showAccountExistsPrompt(
            "A PACEE account already exists for this phone number.",
            email,
          );
          return;
        }

        await registerWithEmail(email, password);
        try {
          await finishSignupProfile({ firstName, phone });
          await refreshProfile();
        } catch (err) {
          if (isDuplicatePhoneError(err)) {
            await logout();
            showAccountExistsPrompt(
              "A PACEE account already exists for this phone number.",
              email,
            );
            return;
          }
          throw err;
        }

        setSignupMessage({
          text: "PACEE profile created. Finish setting up your account.",
          kind: "ok",
        });
        setSuppressGuestRedirect(true);
        router.push("/onboarding");
      } catch (err) {
        if (isDuplicateEmailAuthError(err)) {
          showAccountExistsPrompt(
            "A PACEE account already exists for the given email.",
            email,
          );
          return;
        }
        setSignupMessage({ text: authMessage(err), kind: "error" });
      } finally {
        setBusy(false);
      }
    })();
  }

  function goToSignupTab() {
    setAuthPrompt(null);
    setSigninMessage({ text: "", kind: "" });
    setSignupMessage({ text: "", kind: "" });
    setTab("signup");
    setResetOpen(false);
    router.replace("/signin?tab=signup");
  }

  function goToSigninTab() {
    setAuthPrompt(null);
    setSuppressGuestRedirect(false);
    setSignupMessage({ text: "", kind: "" });
    setSigninMessage({ text: "", kind: "" });
    setTab("signin");
    setResetOpen(false);
    if (signupEmail) setIdentity(signupEmail);
    router.replace("/signin?tab=signin");
  }

  function onGoogle(kind: "signin" | "signup") {
    void (async () => {
      setBusy(true);
      const setMessage = kind === "signin" ? setSigninMessage : setSignupMessage;
      setMessage({ text: "Working…", kind: "" });
      try {
        const result = await loginWithGoogle({ allowCreate: kind === "signup" });
        if (result.isNewUser || !profile) await refreshProfile();

        if (kind === "signup" && !result.isNewUser) {
          await logout();
          showAccountExistsPrompt(
            "A PACEE account already exists for the given gmail.",
          );
          return;
        }

        const signingUp = kind === "signup" && result.isNewUser;
        setMessage({
          text: result.isNewUser ? "Google account connected. Signed in to PACEE." : "Signed in with Google.",
          kind: "ok",
        });
        if (signingUp) setSuppressGuestRedirect(true);
        router.push(
          signingUp
            ? "/onboarding"
            : postLoginDestination(result.user.onboardingStep),
        );
      } catch (err) {
        if (kind === "signin" && isAccountDoesNotExistError(err)) {
          setMessage({ text: ACCOUNT_DOES_NOT_EXIST_MESSAGE, kind: "error" });
          setAuthPrompt({
            type: "missing",
            body: "No PACEE account was found for the given gmail.",
          });
          return;
        }
        if (kind === "signup" && isDuplicateEmailAuthError(err)) {
          showAccountExistsPrompt(
            "A PACEE account already exists for the given gmail.",
          );
          return;
        }
        if (kind === "signin" && isDuplicateEmailAuthError(err)) {
          setMessage({ text: EMAIL_ALREADY_EXISTS_MESSAGE, kind: "error" });
          return;
        }
        setMessage({ text: authMessage(err), kind: "error" });
      } finally {
        setBusy(false);
      }
    })();
  }

  function goBack() {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
      return;
    }
    router.push("/");
  }

  if (blockAuthForm) {
    return (
      <main className="auth-page">
        <button type="button" className="page-back-link auth-back" onClick={goBack}>
          ← Back
        </button>
        <section className="auth-shell">
          <div className="auth-panel">
            <div className="auth-panel-head">
              <div className="eyebrow">Welcome back</div>
              <h2>Never play alone.</h2>
              <p className="auth-note">{user ? "Taking you to your profile…" : "Checking your session…"}</p>
            </div>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="auth-page">
      <button type="button" className="page-back-link auth-back" onClick={goBack}>
        ← Back
      </button>
      <section className="auth-shell">
        <div className="auth-story">
          <Link className="auth-brand" href="/">
            <img src="/assets/pacee-mark.png" alt="PACEE" />
            <span>PACEE</span>
          </Link>
          <div className="auth-orbit" aria-hidden="true">
            <div className="orb">
              <strong>Tonight · 8 PM</strong>
              <span>Football · Hinjewadi</span>
            </div>
            <div className="orb">
              <strong>94% reliable</strong>
              <span>Play with context</span>
            </div>
            <div className="orb">
              <strong>Padel Mixer</strong>
              <span>16 players · Baner</span>
            </div>
          </div>
          <div className="auth-story-copy">
            <h1>
              One profile.
              <br />
              Every game.
            </h1>
            <p>
              Your PACEE account is the same across website and app — your sports, events, bookings, squads, points and
              achievements move with you.
            </p>
          </div>
        </div>
        <div className="auth-panel">
          <div className="auth-panel-head">
            <div className="eyebrow">
              {tab === "signin" ? "Welcome back" : "Welcome to PACEE"}
            </div>
            <h2>Never play alone.</h2>
            <p>Sign in to continue, or create the same PACEE profile you’ll use in the app.</p>
          </div>
          <div className="auth-tabs">
            <button
              type="button"
              className={`auth-tab${tab === "signin" ? " active" : ""}`}
              data-auth-tab="signin"
              onClick={() => {
                setTab("signin");
                setResetOpen(false);
                setAuthPrompt(null);
              }}
            >
              Sign in
            </button>
            <button
              type="button"
              className={`auth-tab${tab === "signup" ? " active" : ""}`}
              data-auth-tab="signup"
              onClick={() => {
                setTab("signup");
                setResetOpen(false);
                setAuthPrompt(null);
              }}
            >
              Create account
            </button>
          </div>
          <div className={`auth-step${tab === "signin" ? " active" : ""}`} data-auth-pane="signin">
            {resetOpen ? (
              <form className="auth-form" onSubmit={onReset}>
                <div className="input-wrap">
                  <label>Email</label>
                  <input name="resetEmail" type="email" placeholder="you@example.com" required />
                </div>
                <button className="btn btn-primary" type="submit" disabled={busy}>
                  Send reset link →
                </button>
                <button type="button" className="auth-forgot" onClick={() => setResetOpen(false)}>
                  Back to sign in
                </button>
                <div className={`auth-message ${signinMessage.kind}`.trim()}>{signinMessage.text}</div>
                <div className="auth-note">We’ll email a reset link if that address has a PACEE account.</div>
              </form>
            ) : null}
            <form
              className="auth-form"
              id="signinForm"
              onSubmit={onSignin}
              hidden={resetOpen}
              aria-hidden={resetOpen}
            >
              <div className="input-wrap">
                <label>Phone or email</label>
                <input
                  name="identity"
                  type="text"
                  placeholder="you@example.com"
                  autoComplete="username"
                  required={!resetOpen}
                  value={identity ?? ""}
                  onChange={(event) => setIdentity(event.target.value)}
                />
              </div>
              <div className="input-wrap">
                <label>Password</label>
                <input name="password" type="password" placeholder="••••••••" required={!resetOpen} />
              </div>
              <button type="button" className="auth-forgot" onClick={() => setResetOpen(true)}>
                Forgot password?
              </button>
              <button className="btn btn-primary" type="submit" disabled={busy}>
                Sign in to PACEE →
              </button>
              <div className="auth-separator">or continue with</div>
              <div className="social-auth single">
                <button type="button" className="google-auth-btn" onClick={() => onGoogle("signin")} disabled={busy}>
                  <GoogleMark />
                  Google
                </button>
              </div>
              <div className={`auth-message ${signinMessage.kind}`.trim()}>{signinMessage.text}</div>
              <div className="auth-note">
                This page uses the shared PACEE account — the same identity as the app.
              </div>
            </form>
          </div>
          <div className={`auth-step${tab === "signup" ? " active" : ""}`} data-auth-pane="signup">
            <form className="auth-form" id="signupForm" onSubmit={onSignup} hidden={tab !== "signup"}>
              <div className="social-auth single">
                <button type="button" className="google-auth-btn" onClick={() => onGoogle("signup")} disabled={busy}>
                  <GoogleMark />
                  Sign up with Google
                </button>
              </div>
              <div className="auth-separator">or sign up with email</div>
              <div className="auth-inline">
                <div className="input-wrap">
                  <label>First name</label>
                  <input id="signupName" name="firstName" type="text" placeholder="Rahul" required={tab === "signup"} />
                </div>
                <div className="input-wrap">
                  <label>Phone</label>
                  <input name="phone" type="tel" placeholder="+91 98xxxxxx" required={tab === "signup"} />
                </div>
              </div>
              <div className="input-wrap">
                <label>Email</label>
                <input
                  name="email"
                  type="email"
                  placeholder="you@example.com"
                  required={tab === "signup"}
                  value={signupEmail ?? ""}
                  onChange={(event) => setSignupEmail(event.target.value)}
                />
              </div>
              <div className="input-wrap">
                <label>Password</label>
                <input name="password" type="password" placeholder="••••••••" required={tab === "signup"} />
              </div>
              <div className="input-wrap">
                <label>Confirm password</label>
                <input name="confirmPassword" type="password" placeholder="••••••••" required={tab === "signup"} />
              </div>
              <button className="btn btn-primary" type="submit" disabled={busy}>
                Create PACEE profile →
              </button>
              <div className={`auth-message ${signupMessage.kind}`.trim()}>{signupMessage.text}</div>
              <div className="auth-note">
                We only ask for enough information to start. Event- or sport-specific details can be completed when
                needed.
              </div>
            </form>
          </div>
        </div>
      </section>

      {authPrompt ? (
        <div
          className="auth-prompt-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-prompt-title"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setAuthPrompt(null);
              setSuppressGuestRedirect(false);
            }
          }}
        >
          <div className="auth-prompt-card">
            <button
              type="button"
              className="auth-prompt-close"
              onClick={() => {
                setAuthPrompt(null);
                setSuppressGuestRedirect(false);
              }}
              aria-label="Close"
            >
              ×
            </button>
            <h3 id="auth-prompt-title">
              {authPrompt.type === "missing"
                ? "Account doesn’t exist"
                : "Account already exists"}
            </h3>
            <p>{authPrompt.body}</p>
            <div className="auth-prompt-actions">
              {authPrompt.type === "missing" ? (
                <button type="button" className="btn btn-primary" onClick={goToSignupTab}>
                  Create an account instead
                </button>
              ) : (
                <button type="button" className="btn btn-primary" onClick={goToSigninTab}>
                  Sign in instead
                </button>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
