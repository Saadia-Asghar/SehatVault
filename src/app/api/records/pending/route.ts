import { handle, requireUser, HttpError } from "@/lib/server";

export const GET = handle(async (req) => {
  const ctx = await requireUser(req);
  const { data, error } = await ctx.db
    .from("medical_records")
    .select("id,doc_type,doc_date,doctor,facility,summary,created_at,medications(name,dose,frequency,duration)")
    .eq("user_id", ctx.userId)
    .eq("status", "pending_patient")
    .order("created_at", { ascending: false });
  if (error) throw new HttpError(500, error.message);
  return Response.json({ entries: data ?? [] }, { headers: { "cache-control": "no-store" } });
});
