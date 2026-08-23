"use client";

import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { FbBadge, FbButton, FbCard, FbInput } from "@/components/fiber";
import { createClient } from "@/lib/supabase/client";

export function AuthGate({ children }: { children: ReactNode }) {
  const supabase = useMemo(() => createClient(), []);
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(Boolean(supabase));
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user);
      setChecking(false);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user ?? null));
    return () => data.subscription.unsubscribe();
  }, [supabase]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    const data = new FormData(event.currentTarget);
    const email = String(data.get("email") ?? "");
    const password = String(data.get("password") ?? "");
    setLoading(true);
    setMessage("");
    const result = mode === "signin"
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({ email, password });
    setLoading(false);
    if (result.error) setMessage(result.error.message);
    else if (mode === "signup" && !result.data.session) setMessage("Check your inbox to confirm your account.");
  }

  if (!supabase) return children;
  if (checking) return <div className="auth-shell"><div className="auth-brand"><span className="brand-mark">A.</span><strong>ApplyPulse</strong></div><span className="mono">Opening workspace…</span></div>;
  if (user) return children;

  return (
    <div className="auth-shell">
      <div className="auth-brand"><span className="brand-mark">A.</span><strong>ApplyPulse</strong><FbBadge tone="positive">Open source</FbBadge></div>
      <FbCard className="auth-card" variant="raised">
        <p className="eyebrow">Outcome intelligence</p>
        <h1>{mode === "signin" ? "Welcome back." : "Start your evidence trail."}</h1>
        <p>Know what is actually getting you interviews.</p>
        <form onSubmit={submit} className="auth-form">
          <FbInput label="Email" name="email" type="email" autoComplete="email" required />
          <FbInput label="Password" name="password" type="password" minLength={8} autoComplete={mode === "signin" ? "current-password" : "new-password"} required helper={mode === "signup" ? "Use at least 8 characters." : undefined} />
          {message ? <div className="auth-message" role="status">{message}</div> : null}
          <FbButton type="submit" size="lg" loading={loading}>{mode === "signin" ? "Sign in" : "Create account"}</FbButton>
        </form>
        <div className="auth-switch"><span>{mode === "signin" ? "New to ApplyPulse?" : "Already have an account?"}</span><FbButton variant="link" size="sm" onClick={() => { setMode((current) => current === "signin" ? "signup" : "signin"); setMessage(""); }}>{mode === "signin" ? "Create account" : "Sign in"}</FbButton></div>
      </FbCard>
      <p className="auth-foot">Private evidence stays scoped to your account through Supabase row-level security.</p>
    </div>
  );
}
