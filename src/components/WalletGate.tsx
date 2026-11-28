"use client";
import { useCallback, useEffect, useState } from "react";
import { FUJI, getEthereum, metamaskDeepLink, shortAddress, switchToFuji, type Eth } from "@/lib/wallet";

export type WalletState = {
  eth: Eth | null | undefined; // undefined = still checking
  account: string | null;
  chainId: string | null;
  ready: boolean;
};

export function useWallet(): WalletState {
  const [eth, setEth] = useState<Eth | null | undefined>(undefined);
  const [account, setAccount] = useState<string | null>(null);
  const [chainId, setChainId] = useState<string | null>(null);

  useEffect(() => {
    const e = getEthereum();
    setEth(e);
    if (!e) return;
    e.request({ method: "eth_accounts" })
      .then((a) => setAccount((a as string[])[0] ?? null))
      .catch(() => {});
    e.request({ method: "eth_chainId" })
      .then((c) => setChainId(String(c).toLowerCase()))
      .catch(() => {});
    const onAccounts = (a: unknown) => setAccount((a as string[])[0] ?? null);
    const onChain = (c: unknown) => setChainId(String(c).toLowerCase());
    e.on?.("accountsChanged", onAccounts);
    e.on?.("chainChanged", onChain);
    return () => {
      e.removeListener?.("accountsChanged", onAccounts);
      e.removeListener?.("chainChanged", onChain);
    };
  }, []);

  return { eth, account, chainId, ready: !!account && chainId === FUJI.chainId };
}

export function WalletBadge({ wallet }: { wallet: WalletState }) {
  if (!wallet.ready || !wallet.account) return null;
  return (
    <a
      href={`${FUJI.blockExplorerUrls[0]}/address/${wallet.account}`}
      target="_blank"
      rel="noreferrer"
      className="chip min-h-8 gap-1.5 text-xs"
      title="Connected MetaMask wallet on Avalanche Fuji"
    >
      <span className="h-2 w-2 rounded-full bg-moss" aria-hidden="true" /> Fuji · {shortAddress(wallet.account)}
    </a>
  );
}

/** Full-page step shown until MetaMask is connected on Avalanche Fuji. */
export default function WalletGate({ wallet }: { wallet: WalletState }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const connect = useCallback(async () => {
    if (!wallet.eth) return;
    setBusy(true);
    setError("");
    try {
      await wallet.eth.request({ method: "eth_requestAccounts" });
      await switchToFuji(wallet.eth);
    } catch (e) {
      const code = (e as { code?: number }).code;
      setError(code === 4001 ? "You cancelled the request in MetaMask." : (e as Error).message || "Could not connect MetaMask.");
    } finally {
      setBusy(false);
    }
  }, [wallet.eth]);

  if (wallet.eth === undefined) {
    return <div className="grid min-h-[50dvh] place-items-center text-oyster-deep">Checking wallet…</div>;
  }

  const wrongNetwork = !!wallet.account && wallet.chainId !== FUJI.chainId;

  return (
    <div className="mx-auto grid min-h-[60dvh] max-w-md place-items-center">
      <div className="card w-full space-y-4 text-center">
        <span className="mx-auto grid size-16 place-items-center rounded-full border border-line-strong text-3xl text-cedar"><i className="icon-wallet" aria-hidden="true" /></span>
        <h2 className="display text-[1.9rem]">
          {wrongNetwork ? "Switch to Avalanche Fuji" : "Connect your wallet"}
        </h2>
        <p className="text-sm text-cedar/80">
          SehatVault records the integrity of your documents and every share on the Avalanche Fuji testnet. Connect
          MetaMask on Fuji to continue. You don&apos;t pay any gas — transactions are sponsored.
        </p>

        {!wallet.eth ? (
          <div className="space-y-2">
            <a href={metamaskDeepLink()} className="btn-primary w-full">Open in MetaMask app</a>
            <a href="https://metamask.io/download/" target="_blank" rel="noreferrer" className="btn-secondary w-full">
              Install MetaMask for your browser
            </a>
            <p className="text-sm text-oyster-deep">On a phone, open SehatVault inside the MetaMask app browser.</p>
          </div>
        ) : wrongNetwork ? (
          <button className="btn-primary w-full" disabled={busy} onClick={() => switchToFuji(wallet.eth!).catch((e) => setError((e as Error).message))}>
            Switch MetaMask to Fuji
          </button>
        ) : (
          <button className="btn-primary w-full" disabled={busy} onClick={connect}>
            {busy ? "Check MetaMask…" : "Connect MetaMask"}
          </button>
        )}

        {error && <p role="alert" className="rounded-xl border border-brick/30 bg-brick-soft p-3 text-sm text-brick">{error}</p>}
        <p className="text-sm text-oyster-deep">Network: Avalanche Fuji C-Chain (chain ID 43113)</p>
      </div>
    </div>
  );
}

/** Compact notice: without MetaMask on Fuji the app runs as an off-chain preview (no anchoring, no QR shares). */
export function WalletBanner({ wallet }: { wallet: WalletState }) {
  const [busy, setBusy] = useState(false);
  if (wallet.eth === undefined) return null;
  const wrongNetwork = !!wallet.account && wallet.chainId !== FUJI.chainId;

  async function connect() {
    if (!wallet.eth) return;
    setBusy(true);
    try {
      await wallet.eth.request({ method: "eth_requestAccounts" });
      await switchToFuji(wallet.eth);
    } catch {
      /* cancelled */
    } finally {
      setBusy(false);
    }
  }

  return (
    <div role="status" className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
      <p className="max-w-2xl">
        <b>Off-chain preview mode.</b> You can browse and add records, but nothing is secured on Avalanche and QR sharing is
        locked. Connect MetaMask on the Fuji network to anchor records and create shares through the SehatVault contract.
      </p>
      {!wallet.eth ? (
        <a href={metamaskDeepLink()} className="btn-primary whitespace-nowrap px-3 py-2 text-sm">Open in MetaMask</a>
      ) : (
        <button onClick={connect} disabled={busy} className="btn-primary whitespace-nowrap px-3 py-2 text-sm">
          {busy ? "Check MetaMask" : wrongNetwork ? "Switch to Fuji" : "Connect wallet"}
        </button>
      )}
    </div>
  );
}
