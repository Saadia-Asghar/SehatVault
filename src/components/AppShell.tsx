"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { isDemoUser, supabase } from "@/lib/client";
import type { Session } from "@supabase/supabase-js";
import WalletGate, { WalletBadge, useWallet } from "@/components/WalletGate";
import Icon from "@/components/Icon";

const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: "home" as const },
  { href: "/upload", label: "Scan", icon: "camera" as const },
  { href: "/timeline", label: "Timeline", icon: "calendar" as const },
  { href: "/agent", label: "Sehat AI", icon: "sparkles" as const },
  { href: "/share", label: "Share", icon: "link" as const },
];

export function Logo() {
  return (
    <span className="font-display text-xl font-extrabold text-brand-ink">
      Sehat<span className="text-brand">Vault</span>
    </span>
  );
}

export default function AppShell({ children, title }: { children: ReactNode; title?: string }) {
  const [state, setState] = useState<"loading" | "in" | "out">("loading");
  const [session, setSession] = useState<Session | null>(null);
  const path = usePathname();
  const router = useRouter();
  const demoUser = isDemoUser(session);
  const wallet = useWallet();

  useEffect(() => {
    supabase()
      .auth.getSession()
      .then(({ data }) => {
        setSession(data.session);
        setState(data.session ? "in" : "out");
      });
    const { data: sub } = supabase().auth.onAuthStateChange((_e, s) => {
      setSession(s);
      setState(s ? "in" : "out");
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (state === "out") router.replace("/login");
  }, [router, state]);

  if (state === "loading" || state === "out") {
    return <div className="grid min-h-dvh place-items-center text-slate-500">Loading…</div>;
  }

  const signOut = () => supabase().auth.signOut();

  return (
    <div className="min-h-dvh">
      {/* Laptop / desktop: fixed sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-20 lg:flex lg:w-60 lg:flex-col lg:border-r lg:border-teal-100 lg:bg-white lg:px-4 lg:py-5">
        <Link href="/" className="mb-8 block px-2">
          <Logo />
        </Link>
        <nav className="space-y-1">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm ${
                path?.startsWith(n.href) ? "bg-teal-50 font-semibold text-brand" : "text-slate-600 hover:bg-teal-50"
              }`}
            >
              <Icon name={n.icon} />
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto space-y-3 px-2 text-sm">
          <WalletBadge wallet={wallet} />
          <div className="flex items-center gap-4">
            <Link href="/privacy" className="text-slate-600 hover:text-brand">Privacy</Link>
            <button onClick={signOut} className="text-slate-600 hover:text-brand">Sign out</button>
          </div>
        </div>
      </aside>

      <div className="pb-24 lg:pb-10 lg:pl-60">
        {/* Phone / tablet header */}
        <header className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-teal-100 bg-white/90 px-4 py-3 backdrop-blur lg:hidden">
          <Link href="/dashboard">
            <Logo />
          </Link>
          <div className="flex items-center gap-3 text-sm">
            <span className="hidden sm:inline-flex">
              <WalletBadge wallet={wallet} />
            </span>
            <Link href="/privacy" className="text-slate-600 hover:text-brand">Privacy</Link>
            {!demoUser && (
              <button onClick={signOut} className="text-slate-600 hover:text-brand">Sign out</button>
            )}
          </div>
        </header>
        {demoUser && (
          <aside className="mx-4 mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 sm:text-sm lg:mx-10">
            <p>You are viewing a demo account with sample data. Changes may be reset.</p>
            <div className="flex shrink-0 items-center gap-3">
              <Link href="/demo" className="font-semibold underline">Demo guide</Link>
              <button onClick={signOut} className="font-semibold underline">Sign out</button>
            </div>
          </aside>
        )}
        <main className="mx-auto w-full max-w-5xl px-4 py-5 sm:px-6 lg:px-10 lg:py-8">
          {title && <h1 className="mb-4 font-display text-2xl font-extrabold text-brand-ink lg:text-3xl">{title}</h1>}
          {wallet.ready ? children : <WalletGate wallet={wallet} />}
        </main>
      </div>

      {/* Phone / tablet bottom navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-10 border-t border-teal-100 bg-white lg:hidden">
        <div className="mx-auto grid max-w-2xl grid-cols-5">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={`flex flex-col items-center py-2 text-xs ${path?.startsWith(n.href) ? "text-brand font-semibold" : "text-slate-500"}`}
            >
              <Icon name={n.icon} />
              {n.label}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
