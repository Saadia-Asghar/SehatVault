import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeSupabase, type Handler } from "../helpers/fakeSupabase";
import { DEMO_RECORDS } from "../../scripts/demo-data";

const state = vi.hoisted(() => ({ db: null as unknown }));
vi.mock("@supabase/supabase-js", () => ({ createClient: () => state.db }));

import { POST as addSamples } from "@/app/api/sample-records/route";

const call = () =>
  addSamples(new Request("http://app.test/api/sample-records", { method: "POST", headers: { authorization: "Bearer t" } }), {
    params: Promise.resolve({}),
  });

let userCounter = 0;
/** A fresh user per test so the per-user rate limiter never leaks between tests. */
function setup(tables: Record<string, Handler> = {}) {
  userCounter += 1;
  const userId = `00000000-0000-4000-8000-${String(userCounter).padStart(12, "0")}`;
  const fake = fakeSupabase(
    {
      medical_records: (q) => (q.has("select") && q.has("eq") && !q.has("delete") ? { count: 0, data: null } : { data: null }),
      medications: () => ({ data: null }),
      lab_results: () => ({ data: null }),
      ...tables,
    },
    { id: userId },
  );
  state.db = fake.client;
  return { fake, userId };
}

describe("POST /api/sample-records", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("copies every sample record into an empty account as confirmed, seeded records", async () => {
    const { fake } = setup();
    const res = await call();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ added: DEMO_RECORDS.length });
    const inserts = fake.ofTable("medical_records").filter((q) => q.has("insert"));
    expect(inserts).toHaveLength(DEMO_RECORDS.length);
    for (const q of inserts) {
      expect(q.arg("insert")).toEqual(expect.objectContaining({ status: "confirmed", is_seed: true }));
    }
  });

  it("refuses an account that already has records", async () => {
    setup({ medical_records: () => ({ count: 3, data: null }) });
    const res = await call();
    expect(res.status).toBe(409);
  });

  it("rolls back every record and file when a medicine insert fails part-way", async () => {
    const { fake, userId } = setup({ medications: () => ({ error: { message: "insert failed" } }) });
    const res = await call();
    expect(res.status).toBe(500);

    const inserted = fake
      .ofTable("medical_records")
      .filter((q) => q.has("insert"))
      .map((q) => (q.arg("insert") as { id: string }).id);
    expect(inserted.length).toBeGreaterThan(0);

    const deletion = fake.ofTable("medical_records").find((q) => q.has("delete"));
    expect(deletion).toBeDefined();
    expect(deletion!.arg("in", 1)).toEqual(inserted);
    expect(deletion!.ops).toContainEqual({ name: "eq", args: ["user_id", userId] });

    const removed = fake.storageCalls.find((c) => c.name === "remove");
    const uploaded = fake.storageCalls.filter((c) => c.name === "upload").map((c) => c.args[0]);
    expect(removed?.args[0]).toEqual(uploaded);
  });

  it("limits how often one user can load samples", async () => {
    setup({ medical_records: () => ({ count: 3, data: null }) });
    const statuses: number[] = [];
    for (let i = 0; i < 6; i++) statuses.push((await call()).status);
    expect(statuses.slice(0, 3)).toEqual([409, 409, 409]);
    expect(statuses).toContain(429);
  });
});
