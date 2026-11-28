import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import { requireUser } from "../src/lib/server";
import { DEMO_ACCOUNTS } from "../src/lib/demoAccounts";
import { findUserByEmail, seedDemo } from "./seed-demo";

const BUCKET = "records";
const SCHEMA_MESSAGE = "Run supabase/schema.sql in the Supabase SQL Editor first.";
const REQUIRED_TABLES = ["profiles", "medical_records", "medications", "lab_results", "share_permissions"];

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Missing ${name}. Set it in .env before running npm run demo:accounts.`);
  return value;
}

function isMissingTable(error: { code?: string; message: string }): boolean {
  return ["42P01", "PGRST204", "PGRST205"].includes(error.code ?? "")
    || /relation .* does not exist|could not find the table/i.test(error.message);
}

async function assertSchemaAndBucket(db: SupabaseClient): Promise<void> {
  for (const table of REQUIRED_TABLES) {
    const { error } = await db.from(table).select("id", { head: true, count: "exact" }).limit(0);
    if (error) {
      if (isMissingTable(error)) throw new Error(SCHEMA_MESSAGE);
      throw new Error(`Could not check ${table}: ${error.message}`);
    }
  }

  const { data, error } = await db.storage.getBucket(BUCKET);
  if (error) {
    if (error.statusCode === "404" || /not found/i.test(error.message)) throw new Error(SCHEMA_MESSAGE);
    throw new Error(`Could not check the ${BUCKET} storage bucket: ${error.message}`);
  }
  if (!data) throw new Error(SCHEMA_MESSAGE);
}

async function createOrUpdateUser(db: SupabaseClient, email: string, password: string, name: string): Promise<User> {
  const existing = await findUserByEmail(db, email);
  if (existing) {
    const { data, error } = await db.auth.admin.updateUserById(existing.id, {
      password,
      email_confirm: true,
      user_metadata: { ...existing.user_metadata, full_name: name },
    });
    if (error) throw new Error(`Could not update ${email}: ${error.message}`);
    if (!data.user) throw new Error(`Supabase did not return the updated user for ${email}.`);
    return data.user;
  }

  const { data, error } = await db.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: name },
  });
  if (error) throw new Error(`Could not create ${email}: ${error.message}`);
  if (!data.user) throw new Error(`Supabase did not return the created user for ${email}.`);
  return data.user;
}

async function ensureProfileThroughRequireUser(db: SupabaseClient, user: User, password: string): Promise<void> {
  if (!user.email) throw new Error(`Supabase returned no email for user ${user.id}.`);
  const { data, error } = await db.auth.signInWithPassword({ email: user.email, password });
  if (error) throw new Error(`Could not open a session to create the profile for ${user.email}: ${error.message}`);
  if (!data.session) throw new Error(`Supabase did not return a session for ${user.email}.`);

  await requireUser(new Request("http://localhost", {
    headers: { authorization: `Bearer ${data.session.access_token}` },
  }));

  const { data: profile, error: profileError } = await db
    .from("profiles")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();
  if (profileError) throw new Error(`Could not verify the profile for ${user.email}: ${profileError.message}`);
  if (!profile) throw new Error(`The profile for ${user.email} was not created.`);
}

async function countRows(db: SupabaseClient, table: string, userId: string): Promise<number> {
  const { count, error } = await db.from(table).select("id", { count: "exact", head: true }).eq("user_id", userId);
  if (error) throw new Error(`Could not count ${table}: ${error.message}`);
  return count ?? 0;
}

async function verifyRecordFiles(db: SupabaseClient, userId: string): Promise<number> {
  const { data: records, error } = await db
    .from("medical_records")
    .select("file_path")
    .eq("user_id", userId);
  if (error) throw new Error(`Could not load record file paths: ${error.message}`);

  const { data: files, error: listError } = await db.storage.from(BUCKET).list(userId, { limit: 1000 });
  if (listError) throw new Error(`Could not list stored documents: ${listError.message}`);
  const storedPaths = new Set((files ?? []).map((file) => `${userId}/${file.name}`));
  const missingPaths = (records ?? [])
    .map((record) => record.file_path as string)
    .filter((path) => !storedPaths.has(path));
  if (missingPaths.length) throw new Error(`Missing document files for ${userId}: ${missingPaths.join(", ")}`);

  const downloads = await Promise.all((records ?? []).map(async (record) => {
    const { data, error: downloadError } = await db.storage.from(BUCKET).download(record.file_path as string);
    if (downloadError || !data) {
      throw new Error(`Could not open document ${record.file_path}: ${downloadError?.message ?? "file not found"}`);
    }
  }));
  return downloads.length;
}

async function main(): Promise<void> {
  const supabaseUrl = requireEnv("NEXT_PUBLIC_SUPABASE_URL");
  const serviceRoleKey = requireEnv("SUPABASE_SERVICE_ROLE_KEY");
  requireEnv("ID_SALT");
  const db = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false } });

  await assertSchemaAndBucket(db);

  for (const account of DEMO_ACCOUNTS) {
    const email = account.email.trim().toLowerCase();
    const user = await createOrUpdateUser(db, email, account.password, account.name);
    await ensureProfileThroughRequireUser(db, user, account.password);
    await seedDemo(db, user, email, { reset: true, anchor: false, profileReady: true, confirmReset: false });

    const records = await countRows(db, "medical_records", user.id);
    const medications = await countRows(db, "medications", user.id);
    const labResults = await countRows(db, "lab_results", user.id);
    const files = await verifyRecordFiles(db, user.id);
    console.log(`\nDemo account ready: ${email}`);
    console.log(`  User ID: ${user.id}`);
    console.log(`  Records: ${records}`);
    console.log(`  Medications: ${medications}`);
    console.log(`  Lab results: ${labResults}`);
    console.log(`  Stored documents: ${files}`);
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
