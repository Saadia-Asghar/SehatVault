import { handle, requireUser, HttpError } from "@/lib/server";
import { parseId } from "@/lib/validate";

export const runtime = "nodejs";

type P = { params: Promise<{ id: string }> };

export const GET = handle<P>(async (req, { params }) => {
  const ctx = await requireUser(req);
  const id = parseId((await params).id);
  const { data: record, error } = await ctx.db
    .from("medical_records")
    .select("file_path")
    .eq("id", id)
    .eq("user_id", ctx.userId)
    .eq("status", "confirmed")
    .maybeSingle();
  if (error) throw new HttpError(500, error.message);
  if (!record) throw new HttpError(404, "Record not found");

  const { data, error: urlError } = await ctx.db.storage.from("records").createSignedUrl(record.file_path, 60);
  if (urlError || !data?.signedUrl) throw new HttpError(500, "Could not create document link");
  return Response.json({ url: data.signedUrl }, { headers: { "cache-control": "no-store" } });
});
