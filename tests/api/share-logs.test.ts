import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeSupabase, type Handler } from "../helpers/fakeSupabase";

const state = vi.hoisted(() => ({ db: null as unknown }));
vi.mock("@supabase/supabase-js", () => ({ createClient: () => state.db }));

import { GET } from "@/app/api/share/[id]/logs/route";

const SHARE_ID = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
const OWNER_ID = "11111111-1111-4111-8111-111111111111";
const OTHER_ID = "22222222-2222-4222-8222-222222222222";
const AUTH = { authorization: "Bearer test-token" };

function setup(userId = OWNER_ID) {
  const fake = fakeSupabase(
    {
      share_permissions: (q) => {
        const userFilter = q.ops.find((op) => op.name === "eq" && op.args[0] === "user_id")?.args[1];
        return { data: userFilter === OWNER_ID ? { id: SHARE_ID } : null };
      },
      access_logs: () => ({
        data: [{ accessed_at: "2026-11-28T10:00:00Z", result: "granted", tx_hash: "0xabc", viewer_name: "Clinic" }],
      }),
    } as Record<string, Handler>,
    { id: userId },
  );
  state.db = fake.client;
  return fake;
}

const call = (id = SHARE_ID) =>
  GET(new Request(`http://app.test/api/share/${id}/logs`, { headers: AUTH }), { params: Promise.resolve({ id }) });

describe("GET /api/share/[id]/logs", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("returns the latest access logs for the owning user, limited to 50", async () => {
    const fake = setup();
    const response = await call();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      logs: [{ accessed_at: "2026-11-28T10:00:00Z", result: "granted", tx_hash: "0xabc", viewer_name: "Clinic" }],
    });
    const shareQuery = fake.ofTable("share_permissions")[0];
    expect(shareQuery.ops.filter((op) => op.name === "eq").map((op) => op.args)).toEqual([
      ["id", SHARE_ID],
      ["user_id", OWNER_ID],
    ]);
    const logsQuery = fake.ofTable("access_logs")[0];
    expect(logsQuery.ops.find((op) => op.name === "eq")?.args).toEqual(["share_id", SHARE_ID]);
    expect(logsQuery.ops.find((op) => op.name === "order")?.args).toEqual(["accessed_at", { ascending: false }]);
    expect(logsQuery.arg("limit")).toBe(50);
  });

  it("returns 404 for another user's share", async () => {
    const fake = setup(OTHER_ID);
    expect((await call()).status).toBe(404);
    expect(fake.ofTable("access_logs")).toHaveLength(0);
  });

  it("returns 404 for malformed ids", async () => {
    const fake = setup();
    expect((await call("not-a-uuid")).status).toBe(404);
    expect(fake.ofTable("share_permissions")).toHaveLength(0);
  });
});
