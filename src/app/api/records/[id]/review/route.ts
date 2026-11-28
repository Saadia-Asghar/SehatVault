import { z } from "zod";
import { handle, requireUser, HttpError } from "@/lib/server";
import { parseId } from "@/lib/validate";

const Body = z.object({ action: z.enum(["accept", "decline"]) });
type Params = { params: Promise<{ id: string }> };

export const POST = handle<Params>(async (req, { params }) => {
  const ctx = await requireUser(req);
  const id = parseId((await params).id);
  const parsed = Body.safeParse(await req.json());
  if (!parsed.success) throw new HttpError(400, "Invalid review action");

  const status = parsed.data.action === "accept" ? "confirmed" : "declined";
  const { data: updated, error } = await ctx.db
    .from("medical_records")
    .update({ status })
    .eq("id", id)
    .eq("user_id", ctx.userId)
    .eq("status", "pending_patient")
    .select("id,status")
    .maybeSingle();
  if (error) throw new HttpError(500, error.message);
  if (!updated) throw new HttpError(404, "Pending entry not found");

  return Response.json({ status });
});
