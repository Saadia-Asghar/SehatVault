import { randomUUID } from "crypto";
import { HttpError, type Ctx } from "./server";
import { commitment, randomHex32, sha256Hex } from "./hash";
import { DEMO_RECORDS, renderDocumentSvg } from "../../scripts/demo-data";

const BUCKET = "records";

type Added = { ids: string[]; paths: string[] };

/** Removes everything a failed sample load created, so the account is empty again and the user can retry. */
async function rollbackSamples(ctx: Ctx, added: Added) {
  if (added.ids.length) {
    const { error } = await ctx.db.from("medical_records").delete().in("id", added.ids).eq("user_id", ctx.userId);
    if (error) console.error("sample rollback: record delete failed", error.message);
  }
  if (added.paths.length) {
    const { error } = await ctx.db.storage.from(BUCKET).remove(added.paths);
    if (error) console.error("sample rollback: file delete failed", error.message);
  }
}

/** Copies the fictional demo history into the signed-in account so new users can try every feature. */
export async function addSampleRecords(ctx: Ctx): Promise<number> {
  const { count, error: countErr } = await ctx.db
    .from("medical_records")
    .select("id", { count: "exact", head: true })
    .eq("user_id", ctx.userId);
  if (countErr) throw new HttpError(500, countErr.message);
  if (count) throw new HttpError(409, "Sample records can only be added to an empty account.");

  const patient = "Sample patient (fictional)";
  const added: Added = { ids: [], paths: [] };
  try {
    for (const r of DEMO_RECORDS) {
      const id = randomUUID();
      const path = `${ctx.userId}/${id}.svg`;
      const buf = Buffer.from(renderDocumentSvg(r, patient), "utf8");
      const up = await ctx.db.storage.from(BUCKET).upload(path, buf, { contentType: "image/svg+xml", upsert: false });
      if (up.error) throw new HttpError(500, `Upload failed: ${up.error.message}`);
      added.paths.push(path);

      const fileSha = sha256Hex(buf);
      const salt = randomHex32();
      added.ids.push(id);
      const ins = await ctx.db.from("medical_records").insert({
        id, user_id: ctx.userId, status: "confirmed", is_seed: true, doc_type: r.doc_type, doc_date: r.doc_date, doctor: r.doctor,
        facility: r.facility, summary: r.summary, extracted: { ...r, uncertain_fields: [] }, uncertain_fields: [], file_path: path,
        file_mime: "image/svg+xml", file_sha256: fileSha, record_salt: salt, commitment: commitment(fileSha, salt),
      });
      if (ins.error) throw new HttpError(500, ins.error.message);

      if (r.medications.length) {
        const meds = await ctx.db
          .from("medications")
          .insert(r.medications.map((m) => ({ ...m, record_id: id, user_id: ctx.userId, uncertain: false })));
        if (meds.error) throw new HttpError(500, meds.error.message);
      }
      if (r.lab_results.length) {
        const labs = await ctx.db
          .from("lab_results")
          .insert(r.lab_results.map((l) => ({ ...l, record_id: id, user_id: ctx.userId, result_date: r.doc_date })));
        if (labs.error) throw new HttpError(500, labs.error.message);
      }
    }
  } catch (e) {
    await rollbackSamples(ctx, added);
    throw e;
  }
  return DEMO_RECORDS.length;
}
