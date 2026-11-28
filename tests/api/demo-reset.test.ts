import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fakeSupabase, type Handler, type Query } from "../helpers/fakeSupabase";

const state = vi.hoisted(() => ({ db: null as unknown }));
vi.mock("@supabase/supabase-js", () => ({ createClient: () => state.db }));

import { POST } from "@/app/api/demo/reset/route";

const DEMO_ID = "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee";
const OTHER_ID = "ffffffff-ffff-4fff-8fff-ffffffffffff";
const DEMO_EMAIL = "reset-demo@example.test";
const CONTEXT = { params: Promise.resolve({}) };

type Data = {
  records?: Array<{ id: string; user_id: string; file_path: string; is_seed: boolean }>;
  shares?: Array<{ id: string; user_id: string }>;
  logs?: Array<{ id: number; share_id: string }>;
};

function filterEq(q: Query, field: string) {
  return q.ops.find((op) => op.name === "eq" && op.args[0] === field)?.args[1];
}

function setup(data: Data = {}) {
  const operations: Record<string, Query[]> = {
    medical_records: [],
    share_permissions: [],
    access_logs: [],
  };
  const handlers: Record<string, Handler> = {
    medical_records: (q) => {
      operations.medical_records.push(q);
      if (q.has("delete")) return { data: null };
      return {
        data: (data.records ?? [])
          .filter((record) => record.user_id === filterEq(q, "user_id"))
          .filter((record) => filterEq(q, "is_seed") === undefined || record.is_seed === filterEq(q, "is_seed"))
          .map(({ file_path }) => ({ file_path })),
      };
    },
    share_permissions: (q) => {
      operations.share_permissions.push(q);
      if (q.has("delete")) return { data: null };
      return { data: (data.shares ?? []).filter((share) => share.user_id === filterEq(q, "user_id")).map(({ id }) => ({ id })) };
    },
    access_logs: (q) => {
      operations.access_logs.push(q);
      if (q.has("delete")) return { data: null };
      const shareIds = q.arg("in", 1) as string[];
      return { data: (data.logs ?? []).filter((log) => shareIds.includes(log.share_id)).map(({ id }) => ({ id })) };
    },
  };
  const fake = fakeSupabase(handlers, { id: DEMO_ID, email: DEMO_EMAIL });
  state.db = fake.client;
  return { ...fake, operations };
}

const call = (headers: Record<string, string>) =>
  POST(new Request("http://app.test/api/demo/reset", { method: "POST", headers }), CONTEXT);

describe("POST /api/demo/reset", () => {
  beforeEach(() => {
    vi.stubEnv("DEMO_MODE", "true");
    vi.stubEnv("DEMO_EMAIL", DEMO_EMAIL);
    vi.stubEnv("DEMO_RESET_KEY", "reset-secret");
    vi.stubEnv("CRON_SECRET", "cron-secret");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("hides the reset endpoint when the key is wrong", async () => {
    const fake = setup();
    const response = await call({ "x-demo-reset-key": "wrong-secret" });

    expect(response.status).toBe(404);
    expect(fake.queries).toHaveLength(0);
    expect(fake.storageCalls).toHaveLength(0);
  });

  it("hides the reset endpoint when demo mode is off", async () => {
    vi.stubEnv("DEMO_MODE", "false");
    const fake = setup();
    const response = await call({ "x-demo-reset-key": "reset-secret" });

    expect(response.status).toBe(404);
    expect(fake.queries).toHaveLength(0);
    expect(fake.storageCalls).toHaveLength(0);
  });

  it("accepts Vercel's CRON_SECRET bearer token", async () => {
    setup();
    const response = await call({ authorization: "Bearer cron-secret" });

    expect(response.status).toBe(200);
  });

  it("deletes only demo-owned non-seed data and its files", async () => {
    const fake = setup({
      records: [
        { id: "record-demo", user_id: DEMO_ID, file_path: `${DEMO_ID}/upload.pdf`, is_seed: false },
        { id: "record-seed", user_id: DEMO_ID, file_path: `${DEMO_ID}/seed.svg`, is_seed: true },
        { id: "record-other", user_id: OTHER_ID, file_path: `${OTHER_ID}/other.pdf`, is_seed: false },
      ],
      shares: [
        { id: "share-demo", user_id: DEMO_ID },
        { id: "share-other", user_id: OTHER_ID },
      ],
      logs: [
        { id: 1, share_id: "share-demo" },
        { id: 2, share_id: "share-other" },
      ],
    });

    const response = await call({ "x-demo-reset-key": "reset-secret" });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      records_deleted: 1,
      shares_deleted: 1,
      access_logs_deleted: 1,
      files_deleted: 1,
    });
    const recordDelete = fake.operations.medical_records.find((query) => query.has("delete"));
    expect(filterEq(recordDelete!, "user_id")).toBe(DEMO_ID);
    expect(filterEq(recordDelete!, "is_seed")).toBe(false);
    const shareDelete = fake.operations.share_permissions.find((query) => query.has("delete"));
    expect(filterEq(shareDelete!, "user_id")).toBe(DEMO_ID);
    const logDelete = fake.operations.access_logs.find((query) => query.has("delete"));
    expect(logDelete?.arg("in", 1)).toEqual(["share-demo"]);
    expect(fake.storageCalls.map((call) => call.args[0])).toEqual([[`${DEMO_ID}/upload.pdf`]]);
  });

  it("leaves seed records untouched", async () => {
    const fake = setup({
      records: [{ id: "record-seed", user_id: DEMO_ID, file_path: `${DEMO_ID}/seed.svg`, is_seed: true }],
    });
    const response = await call({ "x-demo-reset-key": "reset-secret" });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      records_deleted: 0,
      shares_deleted: 0,
      access_logs_deleted: 0,
      files_deleted: 0,
    });
    expect(fake.operations.medical_records.every((query) => !query.has("delete"))).toBe(true);
    expect(fake.storageCalls).toHaveLength(0);
  });
});
