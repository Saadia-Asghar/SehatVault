import { createPublicClient, createWalletClient, http, parseAbi } from "viem";
import { avalancheFuji } from "viem/chains";
import { privateKeyToAccount } from "viem/accounts";
import type { Hex } from "./hash";

const abi = parseAbi([
  "function registerRecord(bytes32 patient, bytes32 commitment)",
  "function verifyRecord(bytes32 patient, bytes32 commitment) view returns (bool)",
  "function registerDoctor(bytes32 doctor)",
  "function revokeDoctor(bytes32 doctor)",
  "function isDoctorVerified(bytes32 doctor) view returns (bool)",
  "function registerEntry(bytes32 patient, bytes32 doctor, bytes32 commitment)",
  "function createShare(bytes32 shareId, bytes32 patient, bytes32 scope, uint64 expiresAt)",
  "function revokeShare(bytes32 shareId, bytes32 patient)",
  "function isShareActive(bytes32 shareId) view returns (bool)",
  "function logAccess(bytes32 shareId)",
]);

function makeClients() {
  if (!process.env.RELAYER_PRIVATE_KEY || !process.env.CONTRACT_ADDRESS) {
    throw new Error("Blockchain not configured (RELAYER_PRIVATE_KEY / CONTRACT_ADDRESS)");
  }
  const transport = http(process.env.FUJI_RPC_URL || "https://api.avax-test.network/ext/bc/C/rpc");
  const rawKey = process.env.RELAYER_PRIVATE_KEY.trim();
  // Accept keys pasted with or without the 0x prefix.
  const account = privateKeyToAccount((rawKey.startsWith("0x") ? rawKey : `0x${rawKey}`) as Hex);
  return {
    address: process.env.CONTRACT_ADDRESS as Hex,
    pub: createPublicClient({ chain: avalancheFuji, transport }),
    wallet: createWalletClient({ chain: avalancheFuji, transport, account }),
  };
}

// Created lazily so `next build` works without secrets.
let clients: ReturnType<typeof makeClients> | null = null;
const c = () => (clients ??= makeClients());

async function wait(hash: Hex) {
  await c().pub.waitForTransactionReceipt({ hash });
  return hash;
}

/**
 * One relayer key signs everything, so sends are queued to stop concurrent requests on this
 * instance from picking the same nonce. Only the send is queued; receipts are awaited in parallel.
 */
let sendQueue: Promise<unknown> = Promise.resolve();
function serialSend(send: () => Promise<Hex>): Promise<Hex> {
  const run = sendQueue.then(send, send);
  sendQueue = run.catch(() => undefined);
  return run;
}

export const chain = {
  registerRecord: async (patient: Hex, commitment: Hex) =>
    wait(await serialSend(() => c().wallet.writeContract({ address: c().address, abi, functionName: "registerRecord", args: [patient, commitment] }))),
  registerDoctor: async (doctor: Hex) =>
    wait(await serialSend(() => c().wallet.writeContract({ address: c().address, abi, functionName: "registerDoctor", args: [doctor] }))),
  revokeDoctor: async (doctor: Hex) =>
    wait(await serialSend(() => c().wallet.writeContract({ address: c().address, abi, functionName: "revokeDoctor", args: [doctor] }))),
  registerEntry: async (patient: Hex, doctor: Hex, commitment: Hex) =>
    wait(await serialSend(() => c().wallet.writeContract({ address: c().address, abi, functionName: "registerEntry", args: [patient, doctor, commitment] }))),
  createShare: async (id: Hex, patient: Hex, scope: Hex, expiresAt: bigint) =>
    wait(await serialSend(() => c().wallet.writeContract({ address: c().address, abi, functionName: "createShare", args: [id, patient, scope, expiresAt] }))),
  revokeShare: async (id: Hex, patient: Hex) =>
    wait(await serialSend(() => c().wallet.writeContract({ address: c().address, abi, functionName: "revokeShare", args: [id, patient] }))),
  /** Sends without waiting for the receipt so the doctor page stays fast. */
  logAccess: (id: Hex) =>
    serialSend(() => c().wallet.writeContract({ address: c().address, abi, functionName: "logAccess", args: [id] })),
  isShareActive: (id: Hex) =>
    c().pub.readContract({ address: c().address, abi, functionName: "isShareActive", args: [id] }),
  verifyRecord: (patient: Hex, commitment: Hex) =>
    c().pub.readContract({ address: c().address, abi, functionName: "verifyRecord", args: [patient, commitment] }),
  isDoctorVerified: (doctor: Hex) =>
    c().pub.readContract({ address: c().address, abi, functionName: "isDoctorVerified", args: [doctor] }),
};

export const explorerTx = (h?: string | null) => (h ? `https://testnet.snowtrace.io/tx/${h}` : null);
export const explorerAddress = () =>
  process.env.CONTRACT_ADDRESS ? `https://testnet.snowtrace.io/address/${process.env.CONTRACT_ADDRESS}` : null;

export type ChainStatus = {
  configured: boolean;
  contract: string | null;
  contractUrl: string | null;
  relayer: string | null;
  relayerBalance: string | null;
  funded: boolean;
  deployed: boolean;
};

/** Read-only health check for the home page. Never throws and never exposes the key. */
export async function chainStatus(): Promise<ChainStatus> {
  const contract = process.env.CONTRACT_ADDRESS?.trim() || null;
  const status: ChainStatus = {
    configured: false, contract, contractUrl: explorerAddress(), relayer: null, relayerBalance: null, funded: false, deployed: false,
  };
  const rawKey = process.env.RELAYER_PRIVATE_KEY?.trim();
  if (!rawKey) return status;
  try {
    const account = privateKeyToAccount((rawKey.startsWith("0x") ? rawKey : `0x${rawKey}`) as Hex);
    const pub = createPublicClient({ chain: avalancheFuji, transport: http(process.env.FUJI_RPC_URL || "https://api.avax-test.network/ext/bc/C/rpc") });
    status.relayer = account.address;
    const wei = await pub.getBalance({ address: account.address });
    status.relayerBalance = (Number(wei) / 1e18).toFixed(4);
    status.funded = wei >= BigInt("10000000000000000"); // 0.01 AVAX
    if (contract) {
      const code = await pub.getCode({ address: contract as Hex });
      status.deployed = !!code && code !== "0x";
    }
    status.configured = status.deployed && status.funded;
  } catch (e) {
    // Leave the defaults so the page still loads, but record why the check failed.
    console.error("chain status check failed", e instanceof Error ? e.message : String(e));
  }
  return status;
}
