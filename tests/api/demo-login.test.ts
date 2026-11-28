import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  createClient: vi.fn(),
  signInWithPassword: vi.fn(),
}));

vi.mock("@supabase/supabase-js", () => ({
  createClient: (...args: unknown[]) => {
    state.createClient(...args);
    return { auth: { signInWithPassword: state.signInWithPassword } };
  },
}));

import { POST } from "@/app/api/demo/login/route";
import { GET as status } from "@/app/api/demo/status/route";

let ipCounter = 0;
const ctx: { params: Promise<Record<string, string>> } = { params: Promise.resolve({}) };
const request = (ip = `198.51.100.${++ipCounter}`) =>
  new Request("http://app.test/api/demo/login", {
    method: "POST",
    headers: { "x-forwarded-for": ip },
  });

const sessionResult = {
  data: {
    session: { access_token: "access-token", refresh_token: "refresh-token", user: { email: "private@example.com" } },
  },
  error: null,
};

describe("demo login routes", () => {
  beforeEach(() => {
    vi.stubEnv("DEMO_MODE", "true");
    vi.stubEnv("DEMO_EMAIL", "private@example.com");
    vi.stubEnv("DEMO_PASSWORD", "private-password");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://supabase.test");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon-key");
    state.createClient.mockReset();
    state.signInWithPassword.mockReset().mockResolvedValue(sessionResult);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it("returns 404 when demo mode is off", async () => {
    vi.stubEnv("DEMO_MODE", "false");

    const response = await POST(request(), ctx);

    expect(response.status).toBe(404);
    expect(state.createClient).not.toHaveBeenCalled();
  });

  it("returns only access and refresh tokens on success", async () => {
    const response = await POST(request(), ctx);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      access_token: "access-token",
      refresh_token: "refresh-token",
    });
    expect(state.createClient).toHaveBeenCalledWith(
      "https://supabase.test",
      "anon-key",
      { auth: { persistSession: false } },
    );
    expect(state.signInWithPassword).toHaveBeenCalledWith({
      email: "private@example.com",
      password: "private-password",
    });
  });

  it("returns a generic error and logs Supabase failures", async () => {
    const error = { message: "Invalid login credentials" };
    state.signInWithPassword.mockResolvedValue({ data: { session: null }, error });
    const log = vi.spyOn(console, "error").mockImplementation(() => {});

    const response = await POST(request(), ctx);
    const body = await response.json();

    expect(response.status).toBe(503);
    expect(body).toEqual({ error: "Demo is not available right now." });
    expect(JSON.stringify(body)).not.toContain("Invalid login credentials");
    expect(log).toHaveBeenCalledWith("Demo login failed", error);
  });

  it("rate-limits requests per IP", async () => {
    const ip = `203.0.113.${++ipCounter}`;
    const responses = await Promise.all(
      Array.from({ length: 21 }, () => POST(request(ip), ctx)),
    );

    expect(responses.slice(0, 20).every((response) => response.status === 200)).toBe(true);
    expect(responses[20].status).toBe(429);
    expect(state.signInWithPassword).toHaveBeenCalledTimes(20);
  });

  it("exposes only the demo-enabled flag from the status route", async () => {
    const response = await status(new Request("http://app.test/api/demo/status"), ctx);

    expect(await response.json()).toEqual({ enabled: true });
  });

  it("returns 404 from the status route when demo mode is unset or disabled", async () => {
    vi.stubEnv("DEMO_MODE", "");

    const response = await status(new Request("http://app.test/api/demo/status"), ctx);

    expect(response.status).toBe(404);
  });
});
