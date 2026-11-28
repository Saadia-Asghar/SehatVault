import { chainStatus } from "@/lib/chain";
import { clientIp, statusLimiter } from "@/lib/ratelimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Two RPC calls per check, so repeat visits within this window reuse the last answer. */
const CACHE_MS = 30_000;
let cached: { at: number; body: Awaited<ReturnType<typeof chainStatus>> } | null = null;
let inflight: Promise<Awaited<ReturnType<typeof chainStatus>>> | null = null;

async function currentStatus() {
  if (cached && Date.now() - cached.at < CACHE_MS) return cached.body;
  inflight ??= chainStatus().finally(() => {
    inflight = null;
  });
  const body = await inflight;
  cached = { at: Date.now(), body };
  return body;
}

/** Public, read-only blockchain health for the home page (addresses and balance only). */
export async function GET(req: Request) {
  if (!statusLimiter.check(clientIp(req))) {
    return Response.json({ error: "Too many requests" }, { status: 429 });
  }
  return Response.json(await currentStatus(), { headers: { "cache-control": "public, max-age=30" } });
}
