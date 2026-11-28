import { handle, requireUser, HttpError } from "@/lib/server";
import { parseId } from "@/lib/validate";

export const GET = handle<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  const ctx = await requireUser(req);
  const { id: rawId } = await params;
  const id = parseId(rawId);

  const { data: share, error: shareError } = await ctx.db
    .from("share_permissions")
    .select("id")
    .eq("id", id)
    .eq("user_id", ctx.userId)
    .maybeSingle();
  if (shareError) throw new HttpError(500, shareError.message);
  if (!share) throw new HttpError(404, "Not found");

  const { data: logs, error: logsError } = await ctx.db
    .from("access_logs")
    .select("accessed_at,result,tx_hash,viewer_name")
    .eq("share_id", id)
    .order("accessed_at", { ascending: false })
    .limit(50);
  if (logsError) throw new HttpError(500, logsError.message);

  return Response.json({ logs: logs ?? [] });
});
