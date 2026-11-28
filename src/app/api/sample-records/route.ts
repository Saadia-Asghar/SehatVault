import { handle, requireUser } from "@/lib/server";
import { addSampleRecords } from "@/lib/sampleData";
import { requireRate, sampleRecordsLimiter } from "@/lib/ratelimit";

export const runtime = "nodejs";
export const maxDuration = 60;

export const POST = handle(async (req) => {
  const ctx = await requireUser(req);
  requireRate(sampleRecordsLimiter, ctx.userId);
  const added = await addSampleRecords(ctx);
  return Response.json({ added });
});
