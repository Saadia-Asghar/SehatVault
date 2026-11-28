"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Logo } from "@/components/AppShell";
import { friendlyAuthError, supabase } from "@/lib/client";

const SUCCESS_MESSAGE = "Password updated. Taking you to your dashboard…";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [updated, setUpdated] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const { data: { subscription } } = supabase().auth.onAuthStateChange((event, session) => {
      if (active && (event === "PASSWORD_RECOVERY" || session)) setReady(true);
    });

    supabase().auth.getSession()
      .then(({ data }) => {
        if (active && data.session) setReady(true);
      })
      .catch((cause: unknown) => {
        if (active) setError(friendlyAuthError(cause instanceof Error ? cause.message : String(cause)));
      });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!updated) return;
    const timeout = window.setTimeout(() => router.replace("/dashboard"), 1500);
    return () => window.clearTimeout(timeout);
  }, [router, updated]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (password.length < 8) {
      setError("Your password needs at least 8 characters.");
      return;
    }

    setBusy(true);
    try {
      const { error: updateError } = await supabase().auth.updateUser({ password });
      if (updateError) throw updateError;
      setUpdated(true);
    } catch (cause) {
      setError(friendlyAuthError(cause instanceof Error ? cause.message : String(cause)));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-5 px-4 py-8">
      <Link href="/" className="mx-auto" aria-label="SehatVault home">
        <Logo />
      </Link>

      <section className="card space-y-5">
        {ready ? (
          <>
            <header className="space-y-1 text-center">
              <h1 className="font-display text-2xl font-extrabold text-brand-ink">Choose a new password</h1>
              <p className="text-sm text-slate-600">Choose a password with at least 8 characters.</p>
            </header>
            <form className="space-y-4" onSubmit={submit}>
              <div>
                <label className="label" htmlFor="new-password">New password</label>
                <input
                  id="new-password"
                  className="input"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
              </div>
              {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
              {updated && <p role="status" className="rounded-lg bg-teal-50 p-3 text-sm text-brand">{SUCCESS_MESSAGE}</p>}
              <button type="submit" className="btn-primary w-full" disabled={busy || updated}>
                {busy ? "Please wait…" : "Update password"}
              </button>
            </form>
          </>
        ) : (
          <>
            <header className="space-y-1 text-center">
              <h1 className="font-display text-2xl font-extrabold text-brand-ink">Reset your password</h1>
              <p className="text-sm text-slate-600">This page works from the link in your reset email.</p>
            </header>
            {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
            <p className="text-center text-sm text-slate-600">
              Need a new link?{" "}
              <Link href="/login" className="font-semibold text-brand underline">Request one</Link>
            </p>
          </>
        )}
      </section>
    </main>
  );
}
