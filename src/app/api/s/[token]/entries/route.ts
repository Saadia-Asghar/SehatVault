import { randomUUID } from "crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { handle, requireUser, HttpError, errorMessage } from "@/lib/server";
import { chain } from "@/lib/chain";
import { commitment, doctorChainId, patientChainId, randomHex32, sha256Hex, type Hex } from "@/lib/hash";
import { doctorEntryLimiter, requireRate } from "@/lib/ratelimit";
import { shareStateFromDb } from "@/lib/shareState";
import { isShareToken } from "@/lib/validate";

export const runtime = "nodejs";
export const maxDuration = 60;

const clean = (value: string) => value.replace(/[\u0000-\u001f\u007f-\u009f]/g, "").trim();
const requiredText = (max: number) => z.string().transform(clean).pipe(z.string().min(1).max(max));
const optionalText = z.string().max(200).transform(clean).nullish().transform((value) => value || null);
const realDate = (value: string) => {
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
};

const Body = z.object({
  doc_type: z.enum(["consultation", "prescription"]),
  doc_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(realDate),
  diagnosis: requiredText(2000),
  notes: z.string().transform(clean).pipe(z.string().max(8000)),
  medications: z.array(z.object({
    name: requiredText(200),
    dose: optionalText,
    frequency: optionalText,
    duration: optionalText,
  })).max(50).default([]),
});

type Params = { params: Promise<{ token: string }> };

async function rollback(
  db: SupabaseClient,
  id: string,
  ownerId: string,
  path: string,
  recordAttempted: boolean,
  uploadAttempted: boolean,
) {
  if (recordAttempted) {
    const { error } = await db.from("medical_records").delete().eq("id", id).eq("user_id", ownerId);
    if (error) console.error("doctor entry rollback: record delete failed", id, error.message);
  }
  if (uploadAttempted) {
    const { error } = await db.storage.from("records").remove([path]);
    if (error) console.error("doctor entry rollback: file delete failed", path, error.message);
  }
}

export const POST = handle<Params>(async (req, { params }) => {
  const ctx = await requireUser(req);
  requireRate(doctorEntryLimiter, ctx.userId);

  const { token } = await params;
  if (!isShareToken(token)) throw new HttpError(404, "Share not found");

  const parsed = Body.safeParse(await req.json());
  if (!parsed.success) throw new HttpError(400, "Please check the doctor entry fields");
  const entry = parsed.data;

  const { data: doctor, error: doctorError } = await ctx.db
    .from("doctors")
    .select("status,doctor_chain_id,full_name,facility")
    .eq("user_id", ctx.userId)
    .maybeSingle();
  if (doctorError) throw new HttpError(500, doctorError.message);
  if (doctor?.status !== "verified" || !doctor.doctor_chain_id) {
    throw new HttpError(403, "Verified doctor access required");
  }

  const expectedDoctorId = doctorChainId(ctx.userId);
  if (doctor.doctor_chain_id.toLowerCase() !== expectedDoctorId.toLowerCase()) {
    throw new HttpError(403, "Verified doctor access required");
  }
  try {
    if (!(await chain.isDoctorVerified(doctor.doctor_chain_id as Hex))) {
      throw new HttpError(403, "Verified doctor access required");
    }
  } catch (e) {
    if (e instanceof HttpError) throw e;
    console.error("doctor verification check failed", errorMessage(e));
    throw new HttpError(503, "Could not confirm doctor verification.");
  }

  const { data: share, error: shareError } = await ctx.db
    .from("share_permissions")
    .select("id,user_id,share_chain_id,status,expires_at")
    .eq("token_hash", sha256Hex(Buffer.from(token)))
    .maybeSingle();
  if (shareError) throw new HttpError(500, shareError.message);
  if (!share) throw new HttpError(404, "Share not found");

  const shareState = shareStateFromDb(share.status, share.expires_at);
  if (shareState === "invalid") throw new HttpError(404, "Share not found");
  if (shareState !== "active") throw new HttpError(410, "Share is no longer active");
  try {
    if (!(await chain.isShareActive(share.share_chain_id as Hex))) {
      throw new HttpError(410, "Share is no longer active");
    }
  } catch (e) {
    if (e instanceof HttpError) throw e;
    console.error("share activity check failed", errorMessage(e));
    throw new HttpError(503, "Could not confirm this share.");
  }

  const id = randomUUID();
  const path = `${share.user_id}/${id}.txt`;
  const file = Buffer.from([
    `Type: ${entry.doc_type}`,
    `Date: ${entry.doc_date}`,
    `Doctor: ${doctor.full_name ?? ""}`,
    `Facility: ${doctor.facility ?? ""}`,
    `Diagnosis: ${entry.diagnosis}`,
    `Notes: ${entry.notes}`,
    "Medications:",
    ...entry.medications.map((medication) =>
      [medication.name, medication.dose, medication.frequency, medication.duration].filter(Boolean).join(" | "),
    ),
  ].join("\n"), "utf8");
  const fileSha = sha256Hex(file);
  const salt = randomHex32();
  const recordCommitment = commitment(fileSha, salt);
  let recordAttempted = false;
  let uploadAttempted = false;

  try {
    uploadAttempted = true;
    const upload = await ctx.db.storage.from("records").upload(path, file, { contentType: "text/plain", upsert: false });
    if (upload.error) throw new HttpError(500, upload.error.message);

    recordAttempted = true;
    const insert = await ctx.db.from("medical_records").insert({
      id,
      user_id: share.user_id,
      added_by_doctor: ctx.userId,
      doctor_verified: true,
      status: "pending_patient",
      doc_type: entry.doc_type,
      doc_date: entry.doc_date,
      doctor: doctor.full_name,
      facility: doctor.facility,
      summary: [`Diagnosis: ${entry.diagnosis}`, entry.notes].filter(Boolean).join("\n\n"),
      extracted: {
        diagnosis_as_written: entry.diagnosis,
        medications: entry.medications,
        summary: entry.notes,
      },
      uncertain_fields: [],
      file_path: path,
      file_mime: "text/plain",
      file_sha256: fileSha,
      record_salt: salt,
      commitment: recordCommitment,
    });
    if (insert.error) throw new HttpError(500, insert.error.message);

    if (entry.medications.length) {
      const medications = await ctx.db.from("medications").insert(
        entry.medications.map((medication) => ({ ...medication, record_id: id, user_id: share.user_id })),
      );
      if (medications.error) throw new HttpError(500, medications.error.message);
    }

    let tx: string;
    try {
      tx = await chain.registerEntry(patientChainId(share.user_id), doctor.doctor_chain_id as Hex, recordCommitment);
    } catch (e) {
      console.error("registerEntry failed", errorMessage(e));
      throw new HttpError(502, "Could not save the doctor entry. Please try again.");
    }

    const { data: updated, error: updateError } = await ctx.db
      .from("medical_records")
      .update({ tx_hash: tx })
      .eq("id", id)
      .eq("user_id", share.user_id)
      .eq("status", "pending_patient")
      .select("id")
      .maybeSingle();
    if (updateError) throw new HttpError(500, updateError.message);
    if (!updated) throw new HttpError(500, "Could not confirm the saved doctor entry");

    return Response.json({ id, status: "pending_patient", tx_hash: tx }, { status: 201, headers: { "cache-control": "no-store" } });
  } catch (e) {
    await rollback(ctx.db, id, share.user_id, path, recordAttempted, uploadAttempted);
    throw e;
  }
});
