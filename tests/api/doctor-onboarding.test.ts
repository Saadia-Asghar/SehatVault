import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fakeSupabase, type Handler } from "../helpers/fakeSupabase";

const state = vi.hoisted(() => ({ db: null as unknown }));
vi.mock("@supabase/supabase-js", () => ({ createClient: () => state.db }));
vi.mock("@/lib/chain", () => ({
  chain: { registerDoctor: vi.fn(), revokeDoctor: vi.fn(), isDoctorVerified: vi.fn() },
}));

import { chain } from "@/lib/chain";
import { POST as registerDoctor } from "@/app/api/doctor/register/route";
import { GET as getDoctor } from "@/app/api/doctor/me/route";
import { GET as listDoctors } from "@/app/api/admin/doctors/route";
import { POST as verifyDoctor } from "@/app/api/admin/doctors/[userId]/verify/route";
import { POST as rejectDoctor } from "@/app/api/admin/doctors/[userId]/reject/route";
import { POST as revokeDoctor } from "@/app/api/admin/doctors/[userId]/revoke/route";
import { doctorChainId } from "@/lib/hash";

const USER_ID = "11111111-1111-4111-8111-111111111111";
const OTHER_USER_ID = "22222222-2222-4222-8222-222222222222";
const ADMIN_USER_ID = "33333333-3333-4333-8333-333333333333";
const AUTH = { authorization: "Bearer test-token", "content-type": "application/json" };
const REGISTRATION = {
  full_name: "Dr. Example",
  license_number: "PMDC-12345",
  specialty: "Cardiology",
  facility: "Example Hospital",
};

function setup(options: {
  userId?: string;
  email?: string;
  doctor?: object | null;
  doctorsHandler?: Handler;
} = {}) {
  const userId = options.userId ?? USER_ID;
  const fake = fakeSupabase(
    {
      doctors: options.doctorsHandler ?? ((q) => {
        if (q.has("insert")) return { data: null };
        if (q.has("update")) return { data: { user_id: USER_ID } };
        if (q.has("eq")) {
          const userFilter = q.ops.find((op) => op.name === "eq" && op.args[0] === "user_id")?.args[1];
          return { data: userFilter === USER_ID ? options.doctor ?? { user_id: USER_ID, status: "pending", doctor_chain_id: null } : null };
        }
        return { data: [] };
      }),
    },
    { id: userId, email: options.email ?? "doctor@example.com" },
  );
  state.db = fake.client;
  return fake;
}

const register = (body: unknown) =>
  registerDoctor(new Request("http://app.test/api/doctor/register", {
    method: "POST",
    headers: AUTH,
    body: JSON.stringify(body),
  }), { params: Promise.resolve({}) });

const getMe = () =>
  getDoctor(new Request("http://app.test/api/doctor/me", { headers: AUTH }), { params: Promise.resolve({}) });

const adminPost = (fn: typeof verifyDoctor | typeof rejectDoctor | typeof revokeDoctor, userId = USER_ID) =>
  fn(new Request(`http://app.test/api/admin/doctors/${userId}/action`, { method: "POST", headers: AUTH }), { params: Promise.resolve({ userId }) });

describe("doctor onboarding APIs", () => {
  beforeEach(() => {
    vi.stubEnv("ID_SALT", "test-id-salt-that-is-long-enough-123");
    vi.stubEnv("ADMIN_EMAILS", "admin@example.com, second-admin@example.com");
    vi.mocked(chain.registerDoctor).mockReset().mockResolvedValue("0xregister");
    vi.mocked(chain.revokeDoctor).mockReset().mockResolvedValue("0xrevoke");
    vi.mocked(chain.isDoctorVerified).mockReset().mockResolvedValue(true);
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("creates a rate-limited pending doctor registration", async () => {
    const fake = setup();
    const response = await register(REGISTRATION);
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ status: "pending" });
    const inserted = fake.ofTable("doctors").find((q) => q.has("insert"))?.arg("insert");
    expect(inserted).toEqual({ user_id: USER_ID, ...REGISTRATION, status: "pending" });
  });

  it("rejects invalid registration details", async () => {
    const fake = setup();
    expect((await register({ ...REGISTRATION, specialty: "  " })).status).toBe(400);
    expect(fake.ofTable("doctors").some((q) => q.has("insert"))).toBe(false);
  });

  it("enforces the registration rate limit per user", async () => {
    const limitedUserId = "44444444-4444-4444-8444-444444444444";
    const statuses: number[] = [];
    for (let i = 0; i < 6; i++) {
      setup({ userId: limitedUserId });
      statuses.push((await register(REGISTRATION)).status);
    }
    expect(statuses.slice(0, 5)).toEqual([201, 201, 201, 201, 201]);
    expect(statuses[5]).toBe(429);
  });

  it("returns only the caller's doctor status", async () => {
    const fake = setup({ userId: OTHER_USER_ID, doctor: { user_id: USER_ID, status: "verified" } });
    expect(await (await getMe()).json()).toEqual({ status: null, chain_verified: false });
    expect(fake.ofTable("doctors")[0].ops.find((op) => op.name === "eq")?.args).toEqual(["user_id", OTHER_USER_ID]);
  });

  it("confirms a verified caller's status against the chain", async () => {
    setup({ doctor: { status: "verified", doctor_chain_id: doctorChainId(USER_ID) } });
    expect(await (await getMe()).json()).toEqual({ status: "verified", chain_verified: true });
    expect(chain.isDoctorVerified).toHaveBeenCalledWith(doctorChainId(USER_ID));
  });

  it("denies admin routes to non-admin users", async () => {
    const fake = setup();
    const response = await adminPost(verifyDoctor);
    expect(response.status).toBe(403);
    expect(fake.ofTable("doctors")).toHaveLength(0);
  });

  it("keeps a doctor pending when on-chain verification fails", async () => {
    vi.mocked(chain.registerDoctor).mockRejectedValue(new Error("RPC details must not reach clients"));
    const fake = setup({ userId: ADMIN_USER_ID, email: "ADMIN@example.com" });
    const response = await adminPost(verifyDoctor);
    expect(response.status).toBe(502);
    expect(JSON.stringify(await response.json())).not.toContain("RPC details");
    expect(chain.registerDoctor).toHaveBeenCalledWith(doctorChainId(USER_ID));
    expect(fake.ofTable("doctors").some((q) => q.has("update"))).toBe(false);
  });

  it("verifies and stores the chain id and transaction after confirmation", async () => {
    const fake = setup({ userId: ADMIN_USER_ID, email: "admin@example.com" });
    const response = await adminPost(verifyDoctor);
    expect(response.status).toBe(200);
    expect(fake.ofTable("doctors").find((q) => q.has("update"))?.arg("update")).toEqual({
      status: "verified",
      doctor_chain_id: doctorChainId(USER_ID),
      tx_hash: "0xregister",
    });
  });

  it("lists pending applications only for admins", async () => {
    const fake = setup({ userId: ADMIN_USER_ID, email: "admin@example.com" });
    const response = await listDoctors(new Request("http://app.test/api/admin/doctors", { headers: AUTH }), { params: Promise.resolve({}) });
    expect(response.status).toBe(200);
    const query = fake.ofTable("doctors")[0];
    expect(query.ops.find((op) => op.name === "eq")?.args).toEqual(["status", "pending"]);
  });

  it("supports rejection and on-chain revocation for admins", async () => {
    const rejectedFake = setup({ userId: ADMIN_USER_ID, email: "admin@example.com" });
    expect((await adminPost(rejectDoctor)).status).toBe(200);
    expect(rejectedFake.ofTable("doctors").find((q) => q.has("update"))?.arg("update")).toEqual({ status: "rejected" });

    const revokedFake = setup({
      userId: ADMIN_USER_ID,
      email: "admin@example.com",
      doctor: { user_id: USER_ID, status: "verified", doctor_chain_id: doctorChainId(USER_ID) },
    });
    expect((await adminPost(revokeDoctor)).status).toBe(200);
    expect(chain.revokeDoctor).toHaveBeenCalledWith(doctorChainId(USER_ID));
    expect(revokedFake.ofTable("doctors").find((q) => q.has("update"))?.arg("update")).toEqual({
      status: "rejected",
      doctor_chain_id: doctorChainId(USER_ID),
    });
  });
});
