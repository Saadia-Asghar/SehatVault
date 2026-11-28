import { randomUUID } from "crypto";
import { HttpError, type Ctx } from "./server";
import { commitment, randomHex32, sha256Hex } from "./hash";
import { DEMO_RECORDS, renderDocumentSvg } from "../../scripts/demo-data";

const BUCKET = "records";

/** Copies the fictional demo history into the signed-in account so new users can try every feature. */
export async function addSampleRecords(ctx: Ctx): Promise<number> {
  const { count, error: countErr } = await ctx.db
    .from("medical_records")
    .select("id", { count: "exact", head: true })
    .eq("user_id", ctx.userId);
  if (countErr) throw new HttpError(500, countErr.message);
  if (count) throw new HttpError(409, "Sample records can only be added to an empty account.");

  const patient = "Sample patient (fictional)";
  for (const r of DEMO_RECORDS) {
    const id = randomUUID();
    const path = `${ctx.userId}/${id}.svg`;
    const buf = Buffer.from(renderDocumentSvg(r, patient), "utf8");
    const up = await ctx.db.storage.from(BUCKET).upload(path, buf, { contentType: "image/svg+xml", upsert: false });
    if (up.error) throw new HttpError(500, `Upload failed: ${up.error.message}`);

    const fileSha = sha256Hex(buf);
    const salt = randomHex32();
    const ins = await ctx.db.from("medical_records").insert({
      id, user_id: ctx.userId, is_seed: true, doc_type: r.doc_type, doc_date: r.doc_date, doctor: r.doctor, facility: r.facility,
      summary: r.summary, extracted: { ...r, uncertain_fields: [] }, uncertain_fields: [], file_path: path, file_mime: "image/svg+xml",
      file_sha256: fileSha, record_salt: salt, commitment: commitment(fileSha, salt),
    });
    if (ins.error) throw new HttpError(500, ins.error.message);
    if (r.medications.length) {
      await ctx.db.from("medications").insert(r.medications.map((m) => ({ ...m, record_id: id, user_id: ctx.userId, uncertain: false })));
    }
    if (r.lab_results.length) {
      await ctx.db.from("lab_results").insert(r.lab_results.map((l) => ({ ...l, record_id: id, user_id: ctx.userId, result_date: r.doc_date })));
    }
  }
  return DEMO_RECORDS.length;
}
