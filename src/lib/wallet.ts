"use client";

/** Avalanche Fuji C-Chain parameters for MetaMask. */
export const FUJI = {
  chainId: "0xa869", // 43113
  chainName: "Avalanche Fuji C-Chain",
  nativeCurrency: { name: "Avalanche", symbol: "AVAX", decimals: 18 },
  rpcUrls: ["https://api.avax-test.network/ext/bc/C/rpc"],
  blockExplorerUrls: ["https://testnet.snowtrace.io"],
};

export type Eth = {
  request(args: { method: string; params?: unknown[] }): Promise<unknown>;
  on?(event: string, fn: (...args: unknown[]) => void): void;
  removeListener?(event: string, fn: (...args: unknown[]) => void): void;
};

export const getEthereum = (): Eth | null =>
  typeof window === "undefined" ? null : ((window as unknown as { ethereum?: Eth }).ethereum ?? null);

export async function switchToFuji(eth: Eth) {
  try {
    await eth.request({ method: "wallet_switchEthereumChain", params: [{ chainId: FUJI.chainId }] });
  } catch (e) {
    // 4902 = chain not added to the wallet yet.
    if ((e as { code?: number }).code === 4902) {
      await eth.request({ method: "wallet_addEthereumChain", params: [FUJI] });
    } else {
      throw e;
    }
  }
}

export const shortAddress = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;

/** Opens the current page inside the MetaMask mobile app browser. */
export const metamaskDeepLink = () =>
  typeof window === "undefined" ? "https://metamask.io/download/" : `https://metamask.app.link/dapp/${window.location.host}${window.location.pathname}`;
