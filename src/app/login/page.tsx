"use client";

import { Suspense, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Icon, Wordmark } from "@/components/ui";
import { DEMO_ACCOUNTS } from "@/lib/demoAccounts";
import {
  friendlyAuthError,
  sendPasswordReset,
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail,
  startDemo,
  supabase,
} from "@/lib/client";

type Mode = "signin" | "signup" | "forgot";

const NOTICE_SHORT = "Prototype on Avalanche Fuji testnet. Please use sample data only. Not medical advice.";

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="grid min-h-dvh place-items-center text-oyster-deep">Loading…</div>}>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(() => searchParams.get("mode") === "signup" ? "signup" : "signin");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [demoBusy, setDemoBusy] = useState(false);
  const [demoEnabled, setDemoEnabled] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/demo/status")
      .then((response) => response.ok ? response.json() : null)
      .then((body: unknown) => {
        if (active && typeof body === "object" && body !== null && "enabled" in body) {
          setDemoEnabled(body.enabled === true);
        }
      })
      .catch(() => {
        if (active) setDemoEnabled(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    supabase().auth.getSession()
      .then(({ data }) => {
        if (active && data.session) router.replace("/dashboard");
      })
      .catch((cause: unknown) => {
        if (active) setError(friendlyAuthError(cause instanceof Error ? cause.message : String(cause)));
      });
    return () => {
      active = false;
    };
  }, [router]);

  function changeMode(nextMode: Mode) {
    setMode(nextMode);
    setShowPassword(false);
    setError("");
    setNotice("");
  }

  function validate(): boolean {
    if (mode === "signup" && !fullName.trim()) {
      setError("Please enter your name.");
      return false;
    }
    if (!email.trim()) {
      setError("Please enter your email address.");
      return false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Please enter a valid email address.");
      return false;
    }
    const isDemoPassword = mode === "signin" && DEMO_ACCOUNTS.some(
      (account) => account.email.toLowerCase() === email.trim().toLowerCase() && account.password === password,
    );
    if (mode !== "forgot" && password.length < 8 && !isDemoPassword) {
      setError("Your password needs at least 8 characters.");
      return false;
    }
    return true;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    if (!validate()) return;

    setBusy(true);
    try {
      if (mode === "signin") {
        const { error: authError } = await signInWithEmail(email.trim(), password);
        if (authError) throw authError;
        router.replace("/dashboard");
      } else if (mode === "signup") {
        const { data, error: authError } = await signUpWithEmail(email.trim(), password, fullName.trim());
        if (authError) throw authError;
        if (data.user?.identities?.length === 0) {
          setError("An account with this email already exists. Try signing in instead.");
        } else if (data.session) {
          router.replace("/dashboard");
        } else {
          setNotice(`We sent a confirmation link to ${email.trim()}. Open it to finish creating your account, then sign in.`);
        }
      } else {
        const { error: authError } = await sendPasswordReset(email.trim());
        if (authError) throw authError;
        setNotice(`If an account exists for ${email.trim()}, we sent a link to choose a new password.`);
      }
    } catch (cause) {
      setError(friendlyAuthError(cause instanceof Error ? cause.message : String(cause)));
    } finally {
      setBusy(false);
    }
  }

  async function continueWithGoogle() {
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const { error: authError } = await signInWithGoogle();
      if (authError) throw authError;
    } catch (cause) {
      setError(friendlyAuthError(cause instanceof Error ? cause.message : String(cause)));
      setBusy(false);
    }
  }

  async function tryDemo() {
    setError("");
    setNotice("");
    setBusy(true);
    setDemoBusy(true);
    try {
      await startDemo();
      router.replace("/dashboard");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Demo is not available right now. Please try again.");
      setBusy(false);
      setDemoBusy(false);
    }
  }

  const heading = mode === "signin"
    ? "Welcome back"
    : mode === "signup"
      ? "Create your account"
      : "Reset your password";
  const subtitle = mode === "signin"
    ? "Sign in to continue to your health records."
    : mode === "signup"
      ? "Start securely managing and sharing your records."
      : "Get a secure link to choose a new password.";

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-2">
      <aside className="hidden border-r border-line bg-paper lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16">
        <Link href="/" aria-label="SehatVault home" className="self-start rounded-md">
          <Wordmark />
        </Link>
        <div className="flex max-w-lg flex-col items-start gap-6">
          <p className="display text-[clamp(2.4rem,4vw,3.6rem)]">Your papers,<br />your say.</p>
          <p className="text-lg text-oyster-deep">
            SehatVault keeps your prescriptions and reports in one place, reads them with AI, and lets any doctor see your
            history through one QR code. Proof and permissions live on the Avalanche blockchain.
          </p>
          <SignInSteps />
          <Link href="/doctor" className="text-sm font-semibold underline">Are you a doctor? Open a patient&apos;s QR here →</Link>
        </div>
        <p className="text-sm text-oyster-deep">{NOTICE_SHORT}</p>
      </aside>

      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-6 px-4 py-10 lg:max-w-lg lg:px-12">
        <Link href="/" className="self-start rounded-md lg:hidden" aria-label="SehatVault home">
          <Wordmark />
        </Link>

        <header>
          <h1 className="display text-[2.6rem]">{heading}</h1>
          <p className="mt-2 text-cedar/80">{subtitle}</p>
        </header>

        <details className="rounded-xl border border-line bg-paper p-4 text-sm lg:hidden">
          <summary className="cursor-pointer font-semibold">What happens after I sign in?</summary>
          <div className="mt-3"><SignInSteps /></div>
          <Link href="/doctor" className="mt-3 inline-block font-semibold underline">Are you a doctor? Open a patient&apos;s QR →</Link>
        </details>

        <section className="space-y-5">
          {mode !== "forgot" && (
            <>
              {demoEnabled && (
                <div className="space-y-2">
                  <button type="button" onClick={tryDemo} disabled={busy} className="btn-primary w-full">
                    <Icon name="eye" />
                    {demoBusy ? "Opening demo…" : "Try the demo (no sign-up)"}
                  </button>
                  <p className="text-center text-sm text-oyster-deep">Explore with a sample patient. No email needed.</p>
                </div>
              )}
              <button type="button" onClick={continueWithGoogle} disabled={busy} className="btn-secondary w-full">
                <GoogleMark />
                Continue with Google
              </button>
              <div className="flex items-center gap-3 text-sm text-oyster-deep">
                <span className="h-px flex-1 bg-line" />
                <span>or use your email</span>
                <span className="h-px flex-1 bg-line" />
              </div>
            </>
          )}

          <form className="space-y-4" onSubmit={submit} noValidate>
            {mode === "signup" && (
              <div>
                <label className="label" htmlFor="full-name">Name</label>
                <input
                  id="full-name"
                  className="input"
                  type="text"
                  autoComplete="name"
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  required
                />
              </div>
            )}

            <div>
              <label className="label" htmlFor="email">Email</label>
              <input
                id="email"
                className="input"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </div>

            {mode !== "forgot" && (
              <div>
                <div className="flex items-baseline justify-between">
                  <label className="label" htmlFor="password">Password</label>
                  {mode === "signin" && (
                    <button type="button" className="text-sm font-bold text-cedar underline" onClick={() => changeMode("forgot")}>
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <input
                    id="password"
                    className="input pr-20"
                    type={showPassword ? "text" : "password"}
                    autoComplete={mode === "signup" ? "new-password" : "current-password"}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="absolute inset-y-1 right-1 rounded-lg px-3 text-sm font-bold text-cedar underline"
                    onClick={() => setShowPassword((shown) => !shown)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    aria-pressed={showPassword}
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
                {mode === "signup" && <p className="mt-1.5 text-sm text-oyster-deep">At least 8 characters.</p>}
              </div>
            )}

            {error && (
              <p role="alert" className="flex gap-2 rounded-xl border border-brick/30 bg-brick-soft p-3 text-sm text-brick">
                <Icon name="warning" className="mt-0.5" />
                {error}
              </p>
            )}
            {notice && (
              <p role="status" className="flex gap-2 rounded-xl border border-moss/30 bg-moss-soft p-3 text-sm text-moss">
                <Icon name="envelope" className="mt-0.5" />
                {notice}
              </p>
            )}

            <button type="submit" className="btn-primary w-full" disabled={busy}>
              {busy
                ? "Please wait…"
                : mode === "signin"
                  ? "Sign in"
                  : mode === "signup"
                    ? "Create account"
                    : "Send reset link"}
            </button>
          </form>

          <p className="text-center text-cedar/80">
            {mode === "signin" ? (
              <>New here?{" "}
                <button type="button" className="font-bold text-cedar underline" onClick={() => changeMode("signup")}>
                  Create an account
                </button>
              </>
            ) : mode === "signup" ? (
              <>Already have an account?{" "}
                <button type="button" className="font-bold text-cedar underline" onClick={() => changeMode("signin")}>
                  Sign in
                </button>
              </>
            ) : (
              <button type="button" className="font-bold text-cedar underline" onClick={() => changeMode("signin")}>
                Back to sign in
              </button>
            )}
          </p>
        </section>

        {process.env.NEXT_PUBLIC_SHOW_DEMO_ACCOUNTS === "true" && mode === "signin" && (
          <section aria-labelledby="demo-account-heading" className="rounded-xl border border-line bg-paper p-4">
            <h2 id="demo-account-heading" className="text-lg font-bold">Try the demo</h2>
            <div className="mt-3 space-y-4">
              {DEMO_ACCOUNTS.map((account) => (
                <div key={account.email} className="space-y-2">
                  <p className="text-sm font-semibold">{account.label}</p>
                  <p className="break-all font-mono text-sm">Email: {account.email}</p>
                  <p className="break-all font-mono text-sm">Password: {account.password}</p>
                  <button
                    type="button"
                    className="btn-secondary w-full"
                    onClick={() => {
                      changeMode("signin");
                      setEmail(account.email);
                      setPassword(account.password);
                    }}
                  >
                    Use this account
                  </button>
                </div>
              ))}
            </div>
            <p className="mt-3 text-sm text-oyster-deep">
              Shared sample account with fictional data. Please don&apos;t enter real medical information.
            </p>
          </section>
        )}

        <p className="text-sm leading-relaxed text-oyster-deep lg:hidden">
          {NOTICE_SHORT}{" "}
        </p>
        <p className="text-sm text-oyster-deep">
          <Link href="/demo" className="underline">Demo guide</Link>
          {" · "}
          <Link href="/privacy" className="underline">Privacy</Link>
        </p>
      </main>
    </div>
  );
}

function GoogleMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" className="h-5 w-5">
      <path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.6c3.9-3.6 6.1-8.8 6.1-15Z" />
      <path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.6-5.1c-1.8 1.2-4.1 2-6.9 2-5.3 0-9.8-3.6-11.4-8.4H5.8v5.3A20 20 0 0 0 24 44Z" />
      <path fill="#FBBC05" d="M12.6 27.6a12 12 0 0 1 0-7.2v-5.3H5.8a20 20 0 0 0 0 17.8l6.8-5.3Z" />
      <path fill="#EA4335" d="M24 11.9c3 0 5.7 1 7.8 3.1l5.8-5.8C34.1 5.9 29.5 4 24 4A20 20 0 0 0 5.8 15.1l6.8 5.3c1.6-4.9 6.1-8.5 11.4-8.5Z" />
    </svg>
  );
}

const SIGN_IN_STEPS = [
  { title: "Sign in", text: "With Google or email. Your records stay private to your account." },
  { title: "Connect your wallet", text: "Link MetaMask on the Avalanche Fuji network. Gas is sponsored, so no crypto to buy." },
  { title: "Secured on Avalanche", text: "Every document gets a tamper-proof fingerprint on-chain, and each QR share is a contract permission you can revoke." },
];

function SignInSteps() {
  return (
    <ol className="space-y-3">
      {SIGN_IN_STEPS.map((s, i) => (
        <li key={s.title} className="flex gap-3">
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-cedar text-sm font-bold">{i + 1}</span>
          <span>
            <span className="block font-semibold">{s.title}</span>
            <span className="text-sm text-oyster-deep">{s.text}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
