import { beforeEach, describe, expect, it, vi } from "vitest";

const chainStatus = vi.hoisted(() => vi.fn());
vi.mock("@/lib/chain", () => ({ chainStatus }));

const STATUS = { configured: true, contract: "0xabc", contractUrl: null, relayer: "0x1", relayerBalance: "0.3", funded: true, deployed: true };
const get = (ip = "203.0.113.7") => new Request("http://app.test/api/status", { headers: { "x-forwarded-for": ip } });

async function freshRoute() {
  vi.resetModules();
  return (await import("@/app/api/status/route")).GET;
}

describe("GET /api/status", () => {
  beforeEach(() => {
    chainStatus.mockReset().mockResolvedValue(STATUS);
  });

  it("returns the chain status", async () => {
    const GET = await freshRoute();
    const res = await GET(get());
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(STATUS);
  });

  it("serves repeat requests from a short cache instead of calling the chain each time", async () => {
    const GET = await freshRoute();
    await GET(get());
    await GET(get());
    await GET(get("198.51.100.2"));
    expect(chainStatus).toHaveBeenCalledTimes(1);
  });

  it("rate limits a single address", async () => {
    const GET = await freshRoute();
    const statuses: number[] = [];
    for (let i = 0; i < 70; i++) statuses.push((await GET(get("192.0.2.9"))).status);
    expect(statuses[0]).toBe(200);
    expect(statuses.at(-1)).toBe(429);
  });
});
