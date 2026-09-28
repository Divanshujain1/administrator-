"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  authMessage,
  finishSignupProfile,
  loginWithEmail,
  loginWithGoogle,
  loginWithPhone,
  mapSkillLevel,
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
  const [tab, setTab] = useState<"signin" | "signup">("signin");
  const [method, setMethod] = useState<"email" | "phone">("email");
  const [resetOpen, setResetOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [signinMessage, setSigninMessage] = useState({ text: "", kind: "" });
  const [signupMessage, setSignupMessage] = useState({ text: "", kind: "" });

  async function run(kind: "signin" | "signup", work: () => Promise<string>, goToProfile = false) {
    setBusy(true);
    const setMessage = kind === "signin" ? setSigninMessage : setSignupMessage;
    setMessage({ text: "Working…", kind: "" });
    try {
      const text = await work();
      setMessage({ text, kind: "ok" });
      if (goToProfile) router.push("/profile");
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

    void run(
      "signin",
      async () => {
        const result =
          method === "email"
            ? await loginWithEmail(String(form.get("email") || "").trim(), password)
            : await loginWithPhone(String(form.get("phone") || "").trim(), password);
        return result.isNewUser ? "Account created. Signed in to PACEE." : "Signed in to PACEE.";
      },
      true,
    );
  }

  function onReset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void run("signin", async () => {
      await resetPassword(String(form.get("resetEmail") || "").trim());
      return "If an account exists for that email, a reset link is on its way.";
    });
  }

  function onSignup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") || "");
    const confirm = String(form.get("confirmPassword") || "");

    if (password !== confirm) {
      setSignupMessage({ text: "Passwords do not match.", kind: "error" });
      return;
    }

    void run(
      "signup",
      async () => {
        await registerWithEmail(String(form.get("email") || "").trim(), password);
        await finishSignupProfile({
          firstName: String(form.get("firstName") || "").trim(),
          city: String(form.get("city") || "").trim(),
          phone: String(form.get("phone") || "").trim(),
          skillLevel: mapSkillLevel(String(form.get("level") || "")),
          sport: String(form.get("sport") || ""),
        });
        return "PACEE profile created. You can use the same account in the app.";
      },
      true,
    );
  }

  function onGoogle(kind: "signin" | "signup") {
    void run(
      kind,
      async () => {
        const result = await loginWithGoogle();
        return result.isNewUser ? "Google account connected. Signed in to PACEE." : "Signed in with Google.";
      },
      true,
    );
  }

  return (
    <main className="auth-page">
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
            <div className="eyebrow">Welcome to PACEE</div>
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
            ) : (
              <form className="auth-form" id="signinForm" onSubmit={onSignin}>
                <div className="auth-method">
                  <button
                    type="button"
                    className={`auth-method-btn${method === "email" ? " active" : ""}`}
                    onClick={() => setMethod("email")}
                  >
                    Email
                  </button>
                  <button
                    type="button"
                    className={`auth-method-btn${method === "phone" ? " active" : ""}`}
                    onClick={() => setMethod("phone")}
                  >
                    Phone
                  </button>
                </div>
                {method === "email" ? (
                  <div className="input-wrap">
                    <label>Email</label>
                    <input name="email" type="email" placeholder="you@example.com" required />
                  </div>
                ) : (
                  <div className="input-wrap">
                    <label>Phone</label>
                    <input name="phone" type="tel" placeholder="+91 98xxxxxx" required />
                  </div>
                )}
                <div className="input-wrap">
                  <label>Password</label>
                  <input name="password" type="password" placeholder="••••••••" required />
                </div>
                {method === "email" ? (
                  <button type="button" className="auth-forgot" onClick={() => setResetOpen(true)}>
                    Forgot password?
                  </button>
                ) : null}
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
            )}
          </div>
          <div className={`auth-step${tab === "signup" ? " active" : ""}`} data-auth-pane="signup">
            <form className="auth-form" id="signupForm" onSubmit={onSignup}>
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
                  <input id="signupName" name="firstName" type="text" placeholder="Rahul" required />
                </div>
                <div className="input-wrap">
                  <label>City</label>
                  <input name="city" type="text" placeholder="Pune" required />
                </div>
              </div>
              <div className="input-wrap">
                <label>Phone</label>
                <input name="phone" type="tel" placeholder="+91 98xxxxxx" required />
              </div>
              <div className="input-wrap">
                <label>Email</label>
                <input name="email" type="email" placeholder="you@example.com" required />
              </div>
              <div className="input-wrap">
                <label>Password</label>
                <input name="password" type="password" placeholder="••••••••" required />
              </div>
              <div className="input-wrap">
                <label>Confirm password</label>
                <input name="confirmPassword" type="password" placeholder="••••••••" required />
              </div>
              <div className="auth-inline">
                <div className="input-wrap">
                  <label>Primary sport</label>
                  <select name="sport">
                    <option>Badminton</option>
                    <option>Football</option>
                    <option>Cricket</option>
                    <option>Padel</option>
                    <option>Pickleball</option>
                    <option>Tennis</option>
                  </select>
                </div>
                <div className="input-wrap">
                  <label>Level</label>
                  <select name="level">
                    <option>Beginner</option>
                    <option>Intermediate</option>
                    <option>Advanced</option>
                    <option>Professional</option>
                  </select>
                </div>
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
    </main>
  );
}
