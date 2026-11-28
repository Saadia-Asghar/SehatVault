"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/client";
import { switchToFuji } from "@/lib/wallet";
import Icon from "@/components/Icon";
import { WalletBadge, useWallet } from "@/components/WalletGate";

/** Header actions on the public home page: connect wallet + sign in (or open the app). */
export default function LandingAuth() {
  const [signedIn, setSignedIn] = useState(false);
  const [busy, setBusy] = useState(false);
  const wallet = useWallet();

  useEffect(() => {
    supabase()
      .auth.getSession()
      .then(({ data }) => setSignedIn(!!data.session))
      .catch(() => {});
  }, []);

  async function connect() {
    if (!wallet.eth) {
      window.open("https://metamask.io/download/", "_blank", "noopener");
      return;
    }
    setBusy(true);
    try {
      await wallet.eth.request({ method: "eth_requestAccounts" });
      await switchToFuji(wallet.eth);
    } catch {
      /* user cancelled */
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex items-center gap-1 sm:gap-2">
      {wallet.ready ? (
        <span className="hidden sm:inline-flex"><WalletBadge wallet={wallet} /></span>
      ) : (
        <button
          onClick={connect}
          disabled={busy}
          className="inline-flex items-center gap-1 rounded-lg border border-teal-200 bg-white px-2 py-2 text-xs font-semibold text-brand hover:bg-teal-50 sm:px-3 sm:text-sm"
        >
          <Icon name="wallet" className="h-4 w-4" />
          {busy ? "Connecting" : wallet.account ? "Switch to Fuji" : "Connect wallet"}
        </button>
      )}
      {signedIn ? (
        <Link href="/dashboard" className="btn-primary whitespace-nowrap px-3 py-2 text-xs sm:text-sm">Open dashboard</Link>
      ) : (
        <>
          <Link href="/login" className="rounded-lg px-2 py-2 text-xs font-semibold text-brand hover:bg-teal-50 sm:text-sm">Sign in</Link>
          <Link href="/login?mode=signup" className="btn-primary whitespace-nowrap px-2 py-2 text-xs sm:px-3 sm:text-sm">Get started</Link>
        </>
      )}
    </div>
  );
}
