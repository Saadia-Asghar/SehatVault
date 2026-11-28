import { handle, requireAdmin, requireUser, HttpError } from "@/lib/server";
import { parseId } from "@/lib/validate";

export const POST = handle<{ params: Promise<{ userId: string }> }>(async (req, { params }) => {
  const ctx = await requireUser(req);
  requireAdmin(ctx);
  const userId = parseId((await params).userId);

  const { data: updated, error } = await ctx.db
    .from("doctors")
    .update({ status: "rejected" })
    .eq("user_id", userId)
    .eq("status", "pending")
    .select("user_id")
    .maybeSingle();
  if (error) throw new HttpError(500, error.message);
  if (!updated) throw new HttpError(404, "Pending doctor not found");

  return Response.json({ status: "rejected" });
});
