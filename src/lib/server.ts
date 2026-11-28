import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import { patientChainId, type Hex } from "./hash";
import { HttpError, toErrorResponse } from "./errors";

export { HttpError, errorMessage } from "./errors";

export const admin = (): SupabaseClient =>
  createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false },
  });

export type Ctx = { db: SupabaseClient; userId: string; patientId: Hex; email: string | null };

export async function upsertUserProfile(db: SupabaseClient, user: User) {
  const patientId = patientChainId(user.id);
  return db.from("profiles").upsert(
    {
      user_id: user.id,
      display_name: (user.user_metadata?.full_name as string | undefined) ?? user.email,
      patient_chain_id: patientId,
    },
    { onConflict: "user_id", ignoreDuplicates: true },
  );
}

const DEMO_USER_PAGE_SIZE = 200;
const DEMO_USER_MAX_PAGES = 25;

let demoUserCache: { email: string; userId: string | null } | null = null;
let demoUserLookup: { email: string; promise: Promise<string | null> } | null = null;

async function lookupDemoUserId(email: string): Promise<string | null> {
  const db = admin();
  for (let page = 1; page <= DEMO_USER_MAX_PAGES; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: DEMO_USER_PAGE_SIZE });
    if (error) {
      console.error("demo user lookup failed", error.message);
      throw new HttpError(503, "Demo account status could not be verified.");
    }
    const user = data.users.find((candidate) => candidate.email?.trim().toLowerCase() === email);
    if (user) return user.id;
    if (data.users.length < DEMO_USER_PAGE_SIZE) return null;
  }
  console.error("demo user lookup reached the page limit");
  throw new HttpError(503, "Demo account status could not be verified.");
}

export async function getDemoUserId(): Promise<string | null> {
  const email = process.env.DEMO_EMAIL?.trim().toLowerCase();
  if (!email) return null;
  if (demoUserCache?.email === email) return demoUserCache.userId;

  if (demoUserLookup?.email !== email) {
    demoUserLookup = { email, promise: lookupDemoUserId(email) };
  }
  const lookup = demoUserLookup;
  try {
    const foundUserId = await lookup.promise;
    if (demoUserLookup === lookup) {
      demoUserCache = { email, userId: foundUserId };
      demoUserLookup = null;
    }
    return foundUserId;
  } catch (error) {
    if (demoUserLookup === lookup) demoUserLookup = null;
    throw error;
  }
}

export async function isDemoUserId(userId: string): Promise<boolean> {
  return (await getDemoUserId()) === userId;
}

export async function isDemoUser(ctx: Pick<Ctx, "userId" | "email">): Promise<boolean> {
  const demoEmail = process.env.DEMO_EMAIL?.trim().toLowerCase();
  if (!demoEmail || ctx.email?.trim().toLowerCase() !== demoEmail) return false;
  return isDemoUserId(ctx.userId);
}

/** Validates the Supabase access token sent in the Authorization header. */
export async function requireUser(req: Request): Promise<Ctx> {
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) throw new HttpError(401, "Not signed in");
  const db = admin();
  const { data, error } = await db.auth.getUser(token);
  if (error || !data.user) throw new HttpError(401, "Session expired, please sign in again");
  const user = data.user;
  const patientId = patientChainId(user.id);
  const { error: profileErr } = await upsertUserProfile(db, user);
  if (profileErr) {
    console.error("profile upsert failed", {
      message: profileErr.message ?? "",
      code: profileErr.code ?? null,
      details: profileErr.details ?? null,
      hint: profileErr.hint ?? null,
    });
  }
  return { db, userId: user.id, patientId, email: user.email ?? null };
}

export function requireAdmin(ctx: Pick<Ctx, "email">): void {
  const email = ctx.email?.trim().toLowerCase();
  const adminEmails = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);
  if (!email || !adminEmails.includes(email)) throw new HttpError(403, "Admin access required");
}

export function handle<C = { params: Promise<Record<string, string>> }>(
  fn: (req: Request, ctx: C) => Promise<Response>,
) {
  return async (req: Request, ctx: C): Promise<Response> => {
    try {
      return await fn(req, ctx);
    } catch (e) {
      return toErrorResponse(e);
    }
  };
}

/** MetaMask address the client says is connected on Avalanche Fuji (sent as x-wallet-address). */
export function connectedWallet(req: Request): string | null {
  const w = req.headers.get("x-wallet-address")?.trim() ?? "";
  return /^0x[0-9a-fA-F]{40}$/.test(w) ? w : null;
}

export const WALLET_REQUIRED =
  "Connect MetaMask on Avalanche Fuji first. QR sharing only works through the SehatVault contract on-chain.";
