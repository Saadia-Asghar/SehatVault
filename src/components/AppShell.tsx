"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { isDemoUser, supabase } from "@/lib/client";
import type { Session } from "@supabase/supabase-js";
import { WalletBadge, WalletBanner, useWallet } from "@/components/WalletGate";
import { Icon, Wordmark } from "@/components/ui";

const NAV = [
  { href: "/dashboard", label: "Home", icon: "home" },
  { href: "/upload", label: "Scan", icon: "camera" },
  { href: "/timeline", label: "Timeline", icon: "layers" },
  { href: "/agent", label: "Sehat AI", icon: "bubble" },
  { href: "/share", label: "Share", icon: "share" },
];

export function Logo() {
  return <Wordmark />;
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
    return (
      <div className="grid min-h-dvh place-items-center text-oyster-deep" role="status">
        <span className="flex items-center gap-2">
          <Icon name="refresh" className="motion-safe:animate-spin" />
          Loading…
        </span>
      </div>
    );
  }

  const signOut = () => supabase().auth.signOut();
  const isActive = (href: string) => path?.startsWith(href) ?? false;

  return (
    <div className="min-h-dvh">
      {/* Laptop / desktop: fixed sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-20 lg:flex lg:w-56 lg:flex-col lg:border-r lg:border-line lg:bg-paper lg:px-4 lg:py-6">
        <Link href="/" className="mb-10 block self-start rounded-md px-2" aria-label="SehatVault home">
          <Logo />
        </Link>
        <nav aria-label="App navigation" className="space-y-1">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={isActive(n.href) ? "page" : undefined}
              className={`flex min-h-11 items-center gap-3 rounded-full px-4 transition-colors ${
                isActive(n.href) ? "bg-rifle font-bold text-merino" : "text-cedar/80 hover:bg-cedar/5 hover:text-cedar"
              }`}
            >
              <Icon name={n.icon} className="text-lg" />
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto space-y-4 px-2 text-sm">
          <WalletBadge wallet={wallet} />
          <div className="flex flex-col gap-2.5 border-t border-line pt-4">
            <Link href="/" className="flex items-center gap-2 whitespace-nowrap text-cedar/80 hover:text-cedar">
              <Icon name="info" />
              About
            </Link>
            <Link href="/privacy" className="flex items-center gap-2 whitespace-nowrap text-cedar/80 hover:text-cedar">
              <Icon name="shield" />
              Privacy
            </Link>
            <button onClick={signOut} className="flex items-center gap-2 whitespace-nowrap text-cedar/80 hover:text-cedar">
              <Icon name="logout" />
              Sign out
            </button>
          </div>
        </div>
      </aside>

      <div className="pb-28 lg:pb-12 lg:pl-56">
        {/* Phone / tablet header */}
        <header className="sticky top-0 z-10 border-b border-line bg-merino lg:hidden">
          <div className="mx-auto flex max-w-3xl items-center justify-between gap-2 px-4 py-3">
            <Link href="/dashboard" className="rounded-md" aria-label="SehatVault home">
              <Logo />
            </Link>
            <div className="flex items-center gap-1">
              <span className="hidden sm:inline-flex">
                <WalletBadge wallet={wallet} />
              </span>
              <Link href="/" className="btn-ghost px-3 text-sm">
                <Icon name="info" />
                <span className="sr-only sm:not-sr-only">About</span>
              </Link>
              <Link href="/privacy" className="btn-ghost px-3 text-sm">
                <Icon name="shield" />
                Privacy
              </Link>
              {!demoUser && (
                <button onClick={signOut} className="btn-ghost px-3 text-sm">
                  <Icon name="logout" />
                  <span className="sr-only sm:not-sr-only">Sign out</span>
                </button>
              )}
            </div>
          </div>
        </header>
        {demoUser && (
          <aside className="mx-auto mt-4 max-w-5xl px-4 sm:px-6 lg:px-10">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-xl border border-kangaroo bg-sand px-4 py-2.5 text-sm">
              <p className="flex items-center gap-2">
                <Icon name="info" />
                You are viewing a demo account with sample data. Changes may be reset.
              </p>
              <div className="flex shrink-0 items-center gap-4">
                <Link href="/demo" className="font-bold underline">Demo guide</Link>
                <button onClick={signOut} className="font-bold underline">Sign out</button>
              </div>
            </div>
          </aside>
        )}
        <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
          {title && <h1 className="display mb-6 text-[clamp(2.2rem,4vw,3rem)]">{title}</h1>}
          {!wallet.ready && <WalletBanner wallet={wallet} />}
          {children}
        </main>
      </div>

      {/* Phone / tablet bottom navigation */}
      <nav aria-label="App navigation" className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-merino pb-[env(safe-area-inset-bottom)] lg:hidden">
        <div className="mx-auto grid max-w-2xl grid-cols-5">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={isActive(n.href) ? "page" : undefined}
              className={`flex min-h-16 flex-col items-center justify-center gap-1 text-sm transition-colors ${
                isActive(n.href) ? "font-bold text-cedar" : "text-oyster-deep hover:text-cedar"
              }`}
            >
              <Icon name={n.icon} className="text-[1.3rem]" />
              <span className="flex items-center gap-1">
                {isActive(n.href) && <span className="size-1.5 rounded-full bg-cedar" aria-hidden="true" />}
                {n.label}
              </span>
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
