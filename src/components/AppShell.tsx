"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { isDemoUser, supabase } from "@/lib/client";
import type { Session } from "@supabase/supabase-js";

const NAV = [
  { href: "/dashboard", label: "Home", icon: "🏠" },
  { href: "/upload", label: "Scan", icon: "📷" },
  { href: "/timeline", label: "Timeline", icon: "🗂️" },
  { href: "/agent", label: "Sehat AI", icon: "✨" },
  { href: "/share", label: "Share", icon: "🔗" },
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

  return (
    <div className="mx-auto min-h-dvh max-w-2xl pb-24">
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-teal-100 bg-white/90 px-4 py-3 backdrop-blur">
        <Link href="/dashboard">
          <Logo />
        </Link>
        <div className="flex items-center gap-3 text-sm">
          <Link href="/privacy" className="text-slate-600 hover:text-brand">
            Privacy
          </Link>
          {!demoUser && (
            <button onClick={() => supabase().auth.signOut()} className="text-slate-600 hover:text-brand">
              Sign out
            </button>
          )}
        </div>
      </header>
      {demoUser && (
        <aside className="mx-3 mt-2 flex items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 sm:text-sm">
          <p>You are viewing a demo account with sample data. Changes may be reset.</p>
          <div className="flex shrink-0 items-center gap-3">
            <Link href="/demo" className="font-semibold underline">Demo guide</Link>
            <button onClick={() => supabase().auth.signOut()} className="font-semibold underline">Sign out</button>
          </div>
        </aside>
      )}
      <main className="px-4 py-5">
        {title && <h1 className="mb-4 font-display text-2xl font-extrabold text-brand-ink">{title}</h1>}
        {children}
      </main>
      <nav className="fixed inset-x-0 bottom-0 z-10 border-t border-teal-100 bg-white">
        <div className="mx-auto grid max-w-2xl grid-cols-5">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={`flex flex-col items-center py-2 text-xs ${path?.startsWith(n.href) ? "text-brand font-semibold" : "text-slate-500"}`}
            >
              <span className="text-lg">{n.icon}</span>
              {n.label}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
