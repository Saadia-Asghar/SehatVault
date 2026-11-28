/**
 * Loads the fictional demo history into one SehatVault account.
 *
 *   npm run seed -- --email demo@example.com            # adds 18 records, anchors each on Fuji
 *   npm run seed -- --email demo@example.com --reset    # first deletes that account's records, files and shares
 *   npm run seed -- --email demo@example.com --no-anchor
 *
 * The account must have signed in with Google once. Needs .env with the Supabase keys and ID_SALT
 * (plus RELAYER_PRIVATE_KEY and CONTRACT_ADDRESS unless --no-anchor).
 */
import { randomUUID } from "node:crypto";
import { resolve } from "node:path";
import { createInterface } from "node:readline/promises";
import { fileURLToPath } from "node:url";
import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import { commitment, patientChainId, randomHex32, sha256Hex, type Hex } from "../src/lib/hash";
import { chain } from "../src/lib/chain";
import { DEMO_RECORDS, type DemoRecord } from "./demo-data";
import { renderDocumentPng } from "./document-image";

const BUCKET = "records";
const PAGE_SIZE = 200;
const MAX_PAGES = 25;

type SupabaseErrorDetails = { message?: string; code?: string; details?: string; hint?: string };

function supabaseFailure(context: string, error: SupabaseErrorDetails): Error {
  const details = JSON.stringify({
    message: error.message ?? "",
    code: error.code ?? null,
    details: error.details ?? null,
    hint: error.hint ?? null,
  }, null, 2);
  return new Error(`${context}: ${details}`);
}

type Args = { email: string; reset: boolean; anchor: boolean };

function parseArgs(argv: string[]): Args {
  const i = argv.indexOf("--email");
  const email = i >= 0 ? argv[i + 1]?.trim().toLowerCase() : "";
  if (!email || !email.includes("@")) throw new Error("Usage: npm run seed -- --email <account email> [--reset] [--no-anchor]");
  return { email, reset: argv.includes("--reset"), anchor: !argv.includes("--no-anchor") };
}

function requireEnv(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing ${name} in .env`);
  return v;
}

export async function findUserByEmail(db: SupabaseClient, email: string): Promise<User | null> {
  for (let page = 1; page <= MAX_PAGES; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: PAGE_SIZE });
    if (error) throw supabaseFailure("Could not list users", error);
    const user = data.users.find((u) => u.email?.toLowerCase() === email);
    if (user) return user;
    if (data.users.length < PAGE_SIZE) break;
  }
  return null;
}

export type SeedOptions = { reset: boolean; anchor: boolean; profileReady?: boolean; confirmReset?: boolean };
export type SeedResult = { userId: string; recordsLoaded: number; medicationsLoaded: number; labResultsLoaded: number };

/** --reset permanently deletes data, so the email must be typed back (Supabase project shown for context). */
async function confirmReset(email: string, count: number) {
  const project = new URL(requireEnv("NEXT_PUBLIC_SUPABASE_URL")).host;
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const answer = await rl.question(
    `--reset permanently deletes ${count} records, their files and all shares of ${email} in ${project}.\nType the email to continue: `,
  );
  rl.close();
  if (answer.trim().toLowerCase() !== email) throw new Error("Reset cancelled.");
}

async function resetAccount(db: SupabaseClient, userId: string) {
  const { data: files, error: listErr } = await db.storage.from(BUCKET).list(userId, { limit: 1000 });
  if (listErr) throw supabaseFailure("Could not list files", listErr);
  if (files?.length) {
    const { error } = await db.storage.from(BUCKET).remove(files.map((f) => `${userId}/${f.name}`));
    if (error) throw supabaseFailure("Could not delete files", error);
  }
  for (const table of ["share_permissions", "medical_records"]) {
    const { error } = await db.from(table).delete().eq("user_id", userId);
    if (error) throw supabaseFailure(`Could not clear ${table}`, error);
  }
  console.log(`Cleared ${files?.length ?? 0} files and all records/shares for this account.`);
}

async function insertRecord(db: SupabaseClient, userId: string, patientId: Hex, r: DemoRecord, displayName: string, anchor: boolean) {
  const id = randomUUID();
  const path = `${userId}/${id}.png`;
  const buf = await renderDocumentPng(r, displayName);
  const fileHash = sha256Hex(buf);
  const { error: upErr } = await db.storage.from(BUCKET).upload(path, buf, { contentType: "image/png", upsert: false });
  if (upErr) throw supabaseFailure("Upload failed", upErr);

  const salt = randomHex32();
  const c = commitment(fileHash, salt);
  const { error } = await db.from("medical_records").insert({
    id, user_id: userId, is_seed: true, doc_type: r.doc_type, doc_date: r.doc_date, doctor: r.doctor, facility: r.facility, summary: r.summary,
    extracted: { ...r }, uncertain_fields: r.uncertain_fields, file_path: path, file_mime: "image/png",
    file_sha256: fileHash, record_salt: salt, commitment: c,
  });
  if (error) throw supabaseFailure("Record insert failed", error);

  if (r.medications.length) {
    const { error: e } = await db.from("medications").insert(r.medications.map((m) => ({ ...m, record_id: id, user_id: userId, uncertain: false })));
    if (e) throw supabaseFailure("Medication insert failed", e);
  }
  if (r.lab_results.length) {
    const { error: e } = await db.from("lab_results").insert(r.lab_results.map((l) => ({ ...l, record_id: id, user_id: userId, result_date: r.doc_date })));
    if (e) throw supabaseFailure("Lab insert failed", e);
  }

  if (!anchor) return null;
  const tx = await chain.registerRecord(patientId, c);
  const { error: txErr } = await db.from("medical_records").update({ tx_hash: tx }).eq("id", id);
  if (txErr) throw supabaseFailure(`Anchored (${tx}) but could not save tx hash`, txErr);
  return tx;
}

export async function seedDemo(db: SupabaseClient, user: User, email: string, options: SeedOptions): Promise<SeedResult> {
  const patientId = patientChainId(user.id);
  const displayName = "Ayesha Khan, 34 (fictional)";
  if (!options.profileReady) {
    const { error: profErr } = await db.from("profiles").upsert({ user_id: user.id, display_name: displayName, patient_chain_id: patientId }, { onConflict: "user_id" });
    if (profErr) throw supabaseFailure("Profile upsert failed", profErr);
  }

  const { count, error: countErr } = await db.from("medical_records").select("id", { count: "exact", head: true }).eq("user_id", user.id);
  if (countErr) throw supabaseFailure("Could not count medical records", countErr);
  if (count && !options.reset) throw new Error(`This account already has ${count} records. Rerun with --reset to replace them.`);
  if (options.reset) {
    if (options.confirmReset !== false) await confirmReset(email, count ?? 0);
    await resetAccount(db, user.id);
  }

  for (const [i, r] of DEMO_RECORDS.entries()) {
    const tx = await insertRecord(db, user.id, patientId, r, displayName, options.anchor);
    console.log(`${String(i + 1).padStart(2)}/${DEMO_RECORDS.length}  ${r.doc_date}  ${r.doc_type.padEnd(12)} ${tx ? `anchored ${tx}` : "saved"}`);
  }
  const result = {
    userId: user.id,
    recordsLoaded: DEMO_RECORDS.length,
    medicationsLoaded: DEMO_RECORDS.reduce((total, record) => total + record.medications.length, 0),
    labResultsLoaded: DEMO_RECORDS.reduce((total, record) => total + record.lab_results.length, 0),
  };
  console.log(`\nDone. Keep the synthetic low-confidence records for the live upload.`);
  console.log(`\nVerify for ${email} (${user.id}):`);
  console.log(`  Records: ${result.recordsLoaded}`);
  console.log(`  Medications: ${result.medicationsLoaded}`);
  console.log(`  Lab results: ${result.labResultsLoaded}`);
  return result;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const db = createClient(requireEnv("NEXT_PUBLIC_SUPABASE_URL"), requireEnv("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });
  if (args.anchor) {
    requireEnv("RELAYER_PRIVATE_KEY");
    requireEnv("CONTRACT_ADDRESS");
  }

  const user = await findUserByEmail(db, args.email);
  if (!user) throw new Error(`No account for ${args.email}. Sign in to the app with Google once using that account, then rerun.`);
  await seedDemo(db, user, args.email, { reset: args.reset, anchor: args.anchor });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  });
}
