"use client";

import "../auth.css";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ArrowRight, LockKeyhole } from "lucide-react";

export default function ResetPasswordPage() {
  const router = useRouter();
  const supabase = createClient();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (password.length < 8) { setError("Use at least 8 characters."); return; }
    if (password !== confirm) { setError("Your passwords do not match."); return; }
    setBusy(true); setError("");
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (updateError) setError(updateError.message);
    else setDone(true);
  }

  return <main className="auth-shell"><div className="auth-art"><div className="auth-brand"><span className="brand-mark">v</span> vybora<span className="brand-dot">.</span></div><div className="auth-art-copy"><div className="eyebrow">A FRESH START</div><h1>Back to your<br/><em>people.</em></h1><p>Set a new password and get back to the moments that matter.</p></div><div className="auth-art-foot">YOUR PEOPLE. YOUR MOMENTS. TOGETHER.</div></div><section className="auth-form-wrap"><div className="auth-form"><div className="eyebrow">ACCOUNT RECOVERY</div><h2>{done ? "You're back in." : "Set a new password."}</h2><p>{done ? "Your password has been updated successfully." : "Choose a strong password you haven't used before."}</p>{done ? <button className="auth-submit" onClick={() => router.replace("/auth")}>Continue to sign in <ArrowRight size={17}/></button> : <form onSubmit={submit}><label className="auth-label">NEW PASSWORD<div><LockKeyhole size={17}/><input required minLength={8} type="password" autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 8 characters"/></div></label><label className="auth-label">CONFIRM PASSWORD<div><LockKeyhole size={17}/><input required minLength={8} type="password" autoComplete="new-password" value={confirm} onChange={e => setConfirm(e.target.value)} placeholder="Enter it again"/></div></label>{error && <div className="auth-alert error">{error}</div>}<button className="auth-submit" disabled={busy}>{busy ? "Updating…" : "Update password"} <ArrowRight size={17}/></button></form>}</div></section></main>;
}
