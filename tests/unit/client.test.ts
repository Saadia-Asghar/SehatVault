import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const auth = vi.hoisted(() => ({
  signUp: vi.fn(),
  signInWithPassword: vi.fn(),
  resetPasswordForEmail: vi.fn(),
  signInWithOAuth: vi.fn(),
  setSession: vi.fn(),
}));
vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({ auth }),
}));

import { friendlyAuthError, isDemoUser, sendPasswordReset, signInWithEmail, signUpWithEmail, startDemo } from "@/lib/client";

describe("email auth helpers", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("window", { location: { origin: "https://sehatvault.test" } });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("signs up with a full name and dashboard confirmation redirect", async () => {
    auth.signUp.mockResolvedValue({ data: { user: { id: "user-1" } }, error: null });
    await signUpWithEmail("person@example.com", "password123", "Ayesha Khan");
    expect(auth.signUp).toHaveBeenCalledWith({
      email: "person@example.com",
      password: "password123",
      options: {
        data: { full_name: "Ayesha Khan" },
        emailRedirectTo: "https://sehatvault.test/dashboard",
      },
    });
  });

  it("signs in with an email and password", async () => {
    auth.signInWithPassword.mockResolvedValue({ data: { user: { id: "user-1" } }, error: null });
    await signInWithEmail("person@example.com", "password123");
    expect(auth.signInWithPassword).toHaveBeenCalledWith({ email: "person@example.com", password: "password123" });
  });

  it("sends a password reset to the reset page", async () => {
    auth.resetPasswordForEmail.mockResolvedValue({ data: {}, error: null });
    await sendPasswordReset("person@example.com");
    expect(auth.resetPasswordForEmail).toHaveBeenCalledWith("person@example.com", {
      redirectTo: "https://sehatvault.test/reset-password",
    });
  });

  it("starts a demo session from the two login tokens", async () => {
    auth.setSession.mockResolvedValue({ data: { session: {} }, error: null });
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      access_token: "access-token",
      refresh_token: "refresh-token",
    }), { status: 200, headers: { "content-type": "application/json" } }));
    vi.stubGlobal("fetch", fetchMock);

    await startDemo();

    expect(fetchMock).toHaveBeenCalledWith("/api/demo/login", { method: "POST" });
    expect(auth.setSession).toHaveBeenCalledWith({
      access_token: "access-token",
      refresh_token: "refresh-token",
    });
  });

  it("throws a friendly message when demo login fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({
      error: "Demo is not available right now.",
    }), { status: 503, headers: { "content-type": "application/json" } })));

    await expect(startDemo()).rejects.toThrow("Demo is not available right now.");
    expect(auth.setSession).not.toHaveBeenCalled();
  });

  it("recognises the configured demo email without relying on letter casing", () => {
    vi.stubEnv("NEXT_PUBLIC_DEMO_EMAIL", "Ayesha.Demo@example.test");
    expect(isDemoUser({ user: { email: "ayesha.demo@example.test" } })).toBe(true);
    expect(isDemoUser({ user: { email: "someone@example.test" } })).toBe(false);
    expect(isDemoUser(null)).toBe(false);
  });
});

describe("friendlyAuthError", () => {
  it.each([
    ["Invalid Login Credentials", "That email or password is not right. Please try again."],
    ["Email not confirmed", "Please confirm your email first. We sent you a link when you signed up."],
    ["User already registered", "An account with this email already exists. Try signing in instead."],
    ["Password must have at least 8 characters", "Your password needs at least 8 characters."],
    ["Rate limit exceeded", "Too many attempts. Please wait a few minutes and try again."],
    ["Too many requests", "Too many attempts. Please wait a few minutes and try again."],
    ["A valid email address is required", "Please enter a valid email address."],
    ["Invalid email address", "Please enter a valid email address."],
    ["Failed to fetch", "Could not reach the server. Check your internet and try again."],
    ["Network connection lost", "Could not reach the server. Check your internet and try again."],
    ["Unexpected provider response", "Something went wrong. Please try again."],
  ])("maps %s to a friendly message", (error, expected) => {
    expect(friendlyAuthError(error)).toBe(expected);
  });
});
