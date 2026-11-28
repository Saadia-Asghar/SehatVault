"use client";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let sb: SupabaseClient | null = null;
export const supabase = () =>
  (sb ??= createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!));

export function isDemoUser(session: { user: { email?: string | null } } | null): boolean {
  const demoEmail = process.env.NEXT_PUBLIC_DEMO_EMAIL?.trim().toLowerCase();
  return Boolean(demoEmail && session?.user.email?.trim().toLowerCase() === demoEmail);
}

const origin = () => window.location.origin;

/** fetch wrapper that sends the Supabase access token. */
export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const { data } = await supabase().auth.getSession();
  const headers = new Headers(init.headers);
  if (data.session) headers.set("authorization", `Bearer ${data.session.access_token}`);
  const wallet = await fujiWallet();
  if (wallet) headers.set("x-wallet-address", wallet);
  const res = await fetch(path, { ...init, headers });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((body as { error?: string }).error || `Request failed (${res.status})`);
  return body as T;
}

export const signUpWithEmail = (email: string, password: string, fullName: string) =>
  supabase().auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName }, emailRedirectTo: `${origin()}/dashboard` },
  });

export const signInWithEmail = (email: string, password: string) =>
  supabase().auth.signInWithPassword({ email, password });

export const sendPasswordReset = (email: string) =>
  supabase().auth.resetPasswordForEmail(email, { redirectTo: `${origin()}/reset-password` });

export function friendlyAuthError(message: string): string {
  const normalized = message.toLowerCase();
  if (normalized.includes("invalid login")) return "That email or password is not right. Please try again.";
  if (normalized.includes("email not confirmed")) return "Please confirm your email first. We sent you a link when you signed up.";
  if (normalized.includes("already registered")) return "An account with this email already exists. Try signing in instead.";
  if (normalized.includes("password") && normalized.includes("characters")) return "Your password needs at least 8 characters.";
  if (normalized.includes("rate limit") || normalized.includes("too many")) return "Too many attempts. Please wait a few minutes and try again.";
  if (normalized.includes("valid email") || normalized.includes("invalid email")) return "Please enter a valid email address.";
  if (normalized.includes("fetch") || normalized.includes("network")) return "Could not reach the server. Check your internet and try again.";
  return "Something went wrong. Please try again.";
}

export const signInWithGoogle = () =>
  supabase().auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${origin()}/dashboard` } });

export async function startDemo(): Promise<void> {
  const unavailable = "Demo is not available right now. Please try again.";
  let response: Response;
  try {
    response = await fetch("/api/demo/login", { method: "POST" });
  } catch {
    throw new Error(unavailable);
  }

  const body = await response.json().catch(() => null) as {
    access_token?: unknown;
    refresh_token?: unknown;
    error?: unknown;
  } | null;
  if (!response.ok || typeof body?.access_token !== "string" || typeof body.refresh_token !== "string") {
    throw new Error(typeof body?.error === "string" ? body.error : unavailable);
  }

  try {
    const { error } = await supabase().auth.setSession({
      access_token: body.access_token,
      refresh_token: body.refresh_token,
    });
    if (error) throw new Error(unavailable);
  } catch {
    throw new Error(unavailable);
  }
}

/** Connected MetaMask account if it is on Avalanche Fuji, otherwise null. Never prompts. */
async function fujiWallet(): Promise<string | null> {
  const eth = typeof window === "undefined" ? null : (window as unknown as { ethereum?: { request(a: { method: string }): Promise<unknown> } }).ethereum;
  if (!eth) return null;
  try {
    const [accounts, chainId] = await Promise.all([eth.request({ method: "eth_accounts" }), eth.request({ method: "eth_chainId" })]);
    const account = (accounts as string[])[0];
    return account && String(chainId).toLowerCase() === "0xa869" ? account : null;
  } catch {
    return null;
  }
}
