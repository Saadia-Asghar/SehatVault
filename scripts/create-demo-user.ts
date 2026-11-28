import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import { idSalt } from "../src/lib/hash";
import { findUserByEmail, seedDemo } from "./seed-demo";

const DISPLAY_NAME = "Ayesha Khan (Demo)";

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value?.trim()) throw new Error(`Missing ${name} in .env`);
  return value.trim();
}

function getPassword(): string {
  const password = process.env.DEMO_PASSWORD;
  if (!password) throw new Error("Missing DEMO_PASSWORD in .env");
  if (password.length < 12) throw new Error("DEMO_PASSWORD must be at least 12 characters.");
  return password;
}

function parseArgs(argv: string[]): { anchor: boolean } {
  if (argv.some((arg) => arg !== "--no-anchor")) {
    throw new Error("Usage: npm run demo:create -- [--no-anchor]");
  }
  return { anchor: !argv.includes("--no-anchor") };
}

async function createOrUpdateUser(db: SupabaseClient, email: string, password: string): Promise<User> {
  const existingUser = await findUserByEmail(db, email);

  if (existingUser) {
    const { data, error } = await db.auth.admin.updateUserById(existingUser.id, {
      password,
      email_confirm: true,
      user_metadata: { ...existingUser.user_metadata, full_name: DISPLAY_NAME },
    });
    if (error) throw new Error(`Could not update demo user: ${error.message}`);
    if (!data.user) throw new Error("Supabase did not return the updated demo user.");
    return data.user;
  }

  const { data, error } = await db.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: DISPLAY_NAME },
  });
  if (error) throw new Error(`Could not create demo user: ${error.message}`);
  if (!data.user) throw new Error("Supabase did not return the created demo user.");
  return data.user;
}

async function main() {
  const { anchor } = parseArgs(process.argv.slice(2));
  const email = requireEnv("DEMO_EMAIL").toLowerCase();
  if (!email.includes("@")) throw new Error("DEMO_EMAIL must be a valid email address.");
  const password = getPassword();

  const supabaseUrl = requireEnv("NEXT_PUBLIC_SUPABASE_URL");
  const serviceRoleKey = requireEnv("SUPABASE_SERVICE_ROLE_KEY");
  idSalt();
  if (anchor) {
    requireEnv("RELAYER_PRIVATE_KEY");
    requireEnv("CONTRACT_ADDRESS");
  }

  const db = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false } });
  const user = await createOrUpdateUser(db, email, password);
  const result = await seedDemo(db, user, email, { reset: true, anchor });

  console.log(`Demo user ID: ${result.userId}`);
  console.log(`Records: ${result.recordsLoaded}`);
  console.log(`Medications: ${result.medicationsLoaded}`);
  console.log(`Lab results: ${result.labResultsLoaded}`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
