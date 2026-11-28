import { chainStatus } from "@/lib/chain";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Public, read-only blockchain health for the home page (addresses and balance only). */
export async function GET() {
  return Response.json(await chainStatus());
}
