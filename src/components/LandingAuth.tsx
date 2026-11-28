"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/client";
import { switchToFuji } from "@/lib/wallet";
import { Icon } from "@/components/ui";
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
    <div className="flex items-center gap-0.5 sm:gap-2">
      {wallet.ready ? (
        <span className="hidden sm:inline-flex"><WalletBadge wallet={wallet} /></span>
      ) : (
        <button onClick={connect} disabled={busy} className="btn-ghost hidden px-3 sm:inline-flex">
          <Icon name="wallet" />
          {busy ? "Connecting" : wallet.account ? "Switch to Fuji" : "Connect wallet"}
        </button>
      )}
      {signedIn ? (
        <Link href="/dashboard" className="btn-primary min-h-11 whitespace-nowrap px-4 sm:px-5">Open dashboard</Link>
      ) : (
        <>
          <Link href="/login" className="btn-ghost whitespace-nowrap px-2 sm:px-3">Sign in</Link>
          <Link href="/login?mode=signup" className="btn-primary min-h-11 whitespace-nowrap px-4 sm:px-5">Get started</Link>
        </>
      )}
    </div>
  );
}
