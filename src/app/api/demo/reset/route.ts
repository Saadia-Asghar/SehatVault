import { timingSafeEqual } from "node:crypto";
import { admin, getDemoUserId, handle, HttpError } from "@/lib/server";

export const runtime = "nodejs";

function secretMatches(candidate: string | null, expected: string | undefined): boolean {
  if (!candidate || !expected) return false;
  const candidateBytes = Buffer.from(candidate);
  const expectedBytes = Buffer.from(expected);
  return candidateBytes.length === expectedBytes.length && timingSafeEqual(candidateBytes, expectedBytes);
}

function authorized(req: Request): boolean {
  const resetKey = process.env.DEMO_RESET_KEY;
  const cronSecret = process.env.CRON_SECRET;
  return secretMatches(req.headers.get("x-demo-reset-key"), resetKey)
    || secretMatches(req.headers.get("authorization"), cronSecret ? `Bearer ${cronSecret}` : undefined);
}

export const POST = handle(async (req) => {
  if (process.env.DEMO_MODE !== "true" || !authorized(req)) {
    throw new HttpError(404, "Not found");
  }

  const userId = await getDemoUserId();
  if (!userId) throw new HttpError(404, "Not found");

  const db = admin();
  const { data: records, error: recordsError } = await db
    .from("medical_records")
    .select("file_path")
    .eq("user_id", userId)
    .eq("is_seed", false);
  if (recordsError) throw new HttpError(500, recordsError.message);

  const filePaths = [...new Set((records ?? []).map((record) => record.file_path as string))];
  const prefix = `${userId}/`;
  if (filePaths.some((path) => !path.startsWith(prefix) || path.split("/").length !== 2 || !path.slice(prefix.length))) {
    throw new HttpError(500, "Could not safely reset demo files.");
  }

  const { data: shares, error: sharesError } = await db
    .from("share_permissions")
    .select("id")
    .eq("user_id", userId);
  if (sharesError) throw new HttpError(500, sharesError.message);
  const shareIds = (shares ?? []).map((share) => share.id as string);

  let accessLogCount = 0;
  if (shareIds.length) {
    const { data: logs, error: logsError } = await db
      .from("access_logs")
      .select("id")
      .in("share_id", shareIds);
    if (logsError) throw new HttpError(500, logsError.message);
    accessLogCount = logs?.length ?? 0;

    const { error: deleteLogsError } = await db.from("access_logs").delete().in("share_id", shareIds);
    if (deleteLogsError) throw new HttpError(500, deleteLogsError.message);
  }

  if (shareIds.length) {
    const { error: deleteSharesError } = await db
      .from("share_permissions")
      .delete()
      .eq("user_id", userId);
    if (deleteSharesError) throw new HttpError(500, deleteSharesError.message);
  }

  const recordCount = records?.length ?? 0;
  if (recordCount) {
    const { error: deleteRecordsError } = await db
      .from("medical_records")
      .delete()
      .eq("user_id", userId)
      .eq("is_seed", false);
    if (deleteRecordsError) throw new HttpError(500, deleteRecordsError.message);
  }

  if (filePaths.length) {
    const { error: filesError } = await db.storage.from("records").remove(filePaths);
    if (filesError) throw new HttpError(500, filesError.message);
  }

  return Response.json({
    records_deleted: recordCount,
    shares_deleted: shareIds.length,
    access_logs_deleted: accessLogCount,
    files_deleted: filePaths.length,
  });
});
