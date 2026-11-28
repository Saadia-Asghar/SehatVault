import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const fake = vi.hoisted(() => ({
  writeContract: vi.fn(),
  waitForTransactionReceipt: vi.fn(),
  readContract: vi.fn(),
  createPublicClient: vi.fn(),
  createWalletClient: vi.fn(),
}));

vi.mock("viem", () => ({
  createPublicClient: fake.createPublicClient,
  createWalletClient: fake.createWalletClient,
  http: vi.fn(() => "fake-transport"),
  parseAbi: vi.fn((abi: unknown) => abi),
}));
vi.mock("viem/chains", () => ({ avalancheFuji: { id: 43113 } }));
vi.mock("viem/accounts", () => ({ privateKeyToAccount: vi.fn(() => ({ address: "0xrelayer" })) }));

import { chain } from "@/lib/chain";

const DOCTOR = `0x${"11".repeat(32)}` as const;
const PATIENT = `0x${"22".repeat(32)}` as const;
const COMMITMENT = `0x${"33".repeat(32)}` as const;

describe("doctor chain wrappers", () => {
  beforeEach(() => {
    vi.stubEnv("RELAYER_PRIVATE_KEY", "0x01");
    vi.stubEnv("CONTRACT_ADDRESS", "0xcontract");
    fake.writeContract.mockReset().mockResolvedValue("0xtransaction");
    fake.waitForTransactionReceipt.mockReset().mockResolvedValue({});
    fake.readContract.mockReset().mockResolvedValue(true);
    fake.createWalletClient.mockReturnValue({ writeContract: fake.writeContract });
    fake.createPublicClient.mockReturnValue({
      waitForTransactionReceipt: fake.waitForTransactionReceipt,
      readContract: fake.readContract,
    });
  });

  afterEach(() => vi.unstubAllEnvs());

  it("registers and revokes a doctor through the queued relayer", async () => {
    await expect(chain.registerDoctor(DOCTOR)).resolves.toBe("0xtransaction");
    expect(fake.writeContract).toHaveBeenLastCalledWith(expect.objectContaining({
      functionName: "registerDoctor",
      args: [DOCTOR],
    }));

    await expect(chain.revokeDoctor(DOCTOR)).resolves.toBe("0xtransaction");
    expect(fake.writeContract).toHaveBeenLastCalledWith(expect.objectContaining({
      functionName: "revokeDoctor",
      args: [DOCTOR],
    }));
    expect(fake.waitForTransactionReceipt).toHaveBeenCalledTimes(2);
  });

  it("registers an entry through the queued relayer and reads doctor verification", async () => {
    await expect(chain.registerEntry(PATIENT, DOCTOR, COMMITMENT)).resolves.toBe("0xtransaction");
    expect(fake.writeContract).toHaveBeenCalledWith(expect.objectContaining({
      functionName: "registerEntry",
      args: [PATIENT, DOCTOR, COMMITMENT],
    }));

    await expect(chain.isDoctorVerified(DOCTOR)).resolves.toBe(true);
    expect(fake.readContract).toHaveBeenCalledWith(expect.objectContaining({
      functionName: "isDoctorVerified",
      args: [DOCTOR],
    }));
  });
});
