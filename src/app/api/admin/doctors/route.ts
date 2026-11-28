import { handle, requireAdmin, requireUser, HttpError } from "@/lib/server";

export const GET = handle(async (req) => {
  const ctx = await requireUser(req);
  requireAdmin(ctx);

  const { data: doctors, error } = await ctx.db
    .from("doctors")
    .select("user_id,full_name,license_number,specialty,facility,created_at")
    .eq("status", "pending")
    .order("created_at", { ascending: false });
  if (error) throw new HttpError(500, error.message);

  return Response.json({ doctors: doctors ?? [] });
});
