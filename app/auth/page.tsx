"use client";

import "./auth.css";
import { FormEvent, Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail, UserRound, Sparkles } from "lucide-react";

function AuthPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const supabase = createClient();
  const [mode, setMode] = useState<"signin" | "signup">("signup");
  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [resetBusy, setResetBusy] = useState(false);

  async function sendPasswordReset() {
    if (!email.trim()) { setError("Enter your email address first."); return; }
    setResetBusy(true); setError(""); setNotice("");
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), { redirectTo: `${window.location.origin}/auth/reset` });
    if (resetError) setError(resetError.message);
    else setNotice("Password reset link sent. Check your inbox.");
    setResetBusy(false);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const normalizedEmail = email.trim().toLowerCase();
      if (mode === "signup") {
        if (!/^[a-zA-Z0-9_]{3,24}$/.test(username)) {
          throw new Error("Username must be 3–24 characters: letters, numbers or underscore.");
        }
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: {
            data: { display_name: displayName.trim(), username: username.trim().toLowerCase() },
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        });
        if (signUpError) throw signUpError;
        if (data.session) {
          router.replace(searchParams.get("next") || "/");
          router.refresh();
        } else {
          setNotice("Account created. Check your email to confirm your address, then sign in.");
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({ email: normalizedEmail, password });
        if (signInError) throw signInError;
        router.replace(searchParams.get("next") || "/");
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-shell">
      <div className="auth-art">
        <div className="auth-brand"><span className="brand-mark">v</span> vybora<span className="brand-dot">.</span></div>
        <div className="auth-art-copy">
          <div className="eyebrow"><Sparkles size={13}/> YOUR PEOPLE. YOUR MOMENTS.</div>
          <h1>Life feels better<br/><em>when shared.</em></h1>
          <p>Find your people, make a plan, and turn an ordinary night into a memory.</p>
          <div className="auth-orbit"><span>✦</span><span>♡</span><span>∞</span></div>
        </div>
        <div className="auth-art-foot">A LITTLE CLOSER, EVEN WHEN YOU'RE FAR APART.</div>
      </div>
      <section className="auth-form-wrap">
        <div className="auth-form">
          <div className="eyebrow">WELCOME TO YOUR SPACE</div>
          <h2>{mode === "signup" ? "Make it a moment." : "Good to see you."}</h2>
          <p>{mode === "signup" ? "Create your VYBORA account and bring your people along." : "Sign in and pick up where your people are."}</p>
          <div className="auth-tabs">
            <button type="button" className={mode === "signup" ? "active" : ""} onClick={() => { setMode("signup"); setError(""); setNotice(""); }}>Create account</button>
            <button type="button" className={mode === "signin" ? "active" : ""} onClick={() => { setMode("signin"); setError(""); setNotice(""); }}>Sign in</button>
          </div>
          <form onSubmit={submit}>
            {mode === "signup" && <>
              <label className="auth-label">YOUR NAME<div><UserRound size={17}/><input required value={displayName} onChange={e => setDisplayName(e.target.value)} placeholder="What should we call you?"/></div></label>
              <label className="auth-label">USERNAME<div><span className="at-sign">@</span><input required minLength={3} maxLength={24} value={username} onChange={e => setUsername(e.target.value)} placeholder="yourname"/></div></label>
            </>}
            <label className="auth-label">EMAIL ADDRESS<div><Mail size={17}/><input required type="email" autoComplete="email" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com"/></div></label>
            <label className="auth-label">PASSWORD<div><LockKeyhole size={17}/><input required minLength={8} type={showPassword ? "text" : "password"} autoComplete={mode === "signup" ? "new-password" : "current-password"} value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 8 characters"/><button type="button" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={16}/> : <Eye size={16}/>}</button></div></label>
            {mode === "signin" && <button type="button" className="forgot-password" onClick={sendPasswordReset} disabled={resetBusy}>{resetBusy ? "Sending reset link…" : "Forgot password?"}</button>}
            {error && <div className="auth-alert error">{error}</div>}
            {notice && <div className="auth-alert success">{notice}</div>}
            <button className="auth-submit" disabled={busy}>{busy ? "Please wait…" : mode === "signup" ? "Create your account" : "Sign in"} <ArrowRight size={17}/></button>
          </form>
          <small className="auth-terms">By continuing, you agree to keep VYBORA a welcoming space for everyone.</small>
        </div>
      </section>
    </main>
  );
}


export default function AuthPage() {
  return <Suspense fallback={<main className="auth-shell"><div className="auth-form-wrap"><p>Loading VYBORA…</p></div></main>}><AuthPageInner /></Suspense>;
}
