import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeSupabase } from "../helpers/fakeSupabase";

const state = vi.hoisted(() => ({ db: null as unknown }));
vi.mock("@supabase/supabase-js", () => ({ createClient: () => state.db }));

import { GET } from "@/app/api/records/[id]/file/route";

const USER_ID = "11111111-1111-4111-8111-111111111111";
const OTHER_USER_ID = "22222222-2222-4222-8222-222222222222";
const RECORD_ID = "33333333-3333-4333-8333-333333333333";
const AUTH = { authorization: "Bearer test-token" };

function setup(ownerId = USER_ID, status = "confirmed") {
  const fake = fakeSupabase({
    medical_records: (q) => {
      const filters = q.ops.filter((op) => op.name === "eq");
      const id = filters.find((op) => op.args[0] === "id")?.args[1];
      const userId = filters.find((op) => op.args[0] === "user_id")?.args[1];
      const recordStatus = filters.find((op) => op.args[0] === "status")?.args[1];
      return id === RECORD_ID && userId === ownerId && recordStatus === status
        ? { data: { file_path: `${ownerId}/${RECORD_ID}.pdf` } }
        : { data: null };
    },
  });
  state.db = fake.client;
  return fake;
}

function call(id = RECORD_ID) {
  return GET(
    new Request(`http://app.test/api/records/${id}/file`, { headers: AUTH }),
    { params: Promise.resolve({ id }) },
  );
}

describe("GET /api/records/[id]/file", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("returns an owner-scoped signed URL with a 60-second lifetime", async () => {
    const fake = setup();
    const response = await call();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ url: `https://files.test/${USER_ID}/${RECORD_ID}.pdf?sig=1` });
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(fake.storageCalls).toContainEqual({
      name: "createSignedUrl",
      args: [`${USER_ID}/${RECORD_ID}.pdf`, 60],
    });
    const recordQuery = fake.ofTable("medical_records")[0];
    expect(recordQuery.ops).toContainEqual({ name: "eq", args: ["user_id", USER_ID] });
    expect(recordQuery.ops).toContainEqual({ name: "eq", args: ["status", "confirmed"] });
  });

  it("returns 404 for another user's record without creating a signed URL", async () => {
    const fake = setup(OTHER_USER_ID);
    const response = await call();
    expect(response.status).toBe(404);
    expect(fake.storageCalls).toHaveLength(0);
  });

  it("does not create links for unconfirmed records", async () => {
    const fake = setup(USER_ID, "pending_patient");
    expect((await call()).status).toBe(404);
    expect(fake.storageCalls).toHaveLength(0);
  });
});
