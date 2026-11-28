import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeSupabase, type Handler } from "../helpers/fakeSupabase";

const state = vi.hoisted(() => ({ db: null as unknown }));
vi.mock("@supabase/supabase-js", () => ({ createClient: () => state.db }));
vi.mock("@/lib/chain", () => ({
  chain: {
    isDoctorVerified: vi.fn(),
    isShareActive: vi.fn(),
    registerEntry: vi.fn(),
  },
  explorerTx: (hash?: string | null) => (hash ? `https://explorer.test/tx/${hash}` : null),
  explorerAddress: () => null,
}));

import { chain } from "@/lib/chain";
import { POST as addEntry } from "@/app/api/s/[token]/entries/route";
import { GET as pendingEntries } from "@/app/api/records/pending/route";
import { POST as reviewEntry } from "@/app/api/records/[id]/review/route";
import { GET as listRecords } from "@/app/api/records/route";
import { doctorChainId, patientChainId } from "@/lib/hash";

const DOCTOR_USER = "11111111-1111-4111-8111-111111111111";
const PATIENT_USER = "22222222-2222-4222-8222-222222222222";
const OTHER_USER = "33333333-3333-4333-8333-333333333333";
const RECORD_ID = "44444444-4444-4444-8444-444444444444";
const TOKEN = "T".repeat(32);
const AUTH = { authorization: "Bearer test-token", "content-type": "application/json" };
const ENTRY = {
  doc_type: "consultation",
  doc_date: "2026-11-28",
  diagnosis: "Seasonal allergy",
  notes: "Follow up if symptoms continue.",
  medications: [{ name: "Example medicine", dose: "10 mg", frequency: "Once daily", duration: "5 days" }],
};
const FUTURE = new Date(Date.now() + 60_000).toISOString();

function setup(options: {
  userId?: string;
  doctor?: object | null;
  share?: object | null;
  tables?: Record<string, Handler>;
} = {}) {
  const userId = options.userId ?? DOCTOR_USER;
  const fake = fakeSupabase({
    doctors: () => ({
      data: options.doctor === undefined
        ? { status: "verified", doctor_chain_id: doctorChainId(userId), full_name: "Dr. Test", facility: "Test Clinic" }
        : options.doctor,
    }),
    share_permissions: () => ({
      data: options.share === undefined
        ? { id: "share-1", user_id: PATIENT_USER, share_chain_id: `0x${"aa".repeat(32)}`, status: "active", expires_at: FUTURE }
        : options.share,
    }),
    medical_records: () => ({ data: null }),
    medications: () => ({ data: null }),
    ...options.tables,
  }, { id: userId, email: "doctor@example.com" });
  state.db = fake.client;
  return fake;
}

const add = (body: unknown = ENTRY) =>
  addEntry(new Request(`http://app.test/api/s/${TOKEN}/entries`, {
    method: "POST",
    headers: AUTH,
    body: JSON.stringify(body),
  }), { params: Promise.resolve({ token: TOKEN }) });

const listPending = () =>
  pendingEntries(new Request("http://app.test/api/records/pending", { headers: AUTH }), { params: Promise.resolve({}) });

const review = (id: string, action: "accept" | "decline") =>
  reviewEntry(new Request(`http://app.test/api/records/${id}/review`, {
    method: "POST",
    headers: AUTH,
    body: JSON.stringify({ action }),
  }), { params: Promise.resolve({ id }) });

describe("POST /api/s/[token]/entries", () => {
  beforeEach(() => {
    vi.stubEnv("ID_SALT", "doctor-entry-test-salt-with-at-least-32");
    vi.mocked(chain.isDoctorVerified).mockReset().mockResolvedValue(true);
    vi.mocked(chain.isShareActive).mockReset().mockResolvedValue(true);
    vi.mocked(chain.registerEntry).mockReset().mockResolvedValue("0xentry");
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("denies doctors not verified on-chain", async () => {
    vi.mocked(chain.isDoctorVerified).mockResolvedValue(false);
    const fake = setup();
    expect((await add()).status).toBe(403);
    expect(fake.storageCalls).toHaveLength(0);
    expect(chain.registerEntry).not.toHaveBeenCalled();
  });

  it("denies doctors not verified in the database", async () => {
    const fake = setup({ doctor: { status: "pending", doctor_chain_id: doctorChainId(DOCTOR_USER) } });
    expect((await add()).status).toBe(403);
    expect(chain.isDoctorVerified).not.toHaveBeenCalled();
    expect(fake.storageCalls).toHaveLength(0);
  });

  it("rejects malformed entry bodies before storing anything", async () => {
    const fake = setup();
    expect((await add({ ...ENTRY, doc_date: "2026-02-31" })).status).toBe(400);
    expect(fake.storageCalls).toHaveLength(0);
    expect(fake.ofTable("medical_records").some((q) => q.has("insert"))).toBe(false);
  });

  it.each([
    ["expired", { id: "share-1", user_id: PATIENT_USER, share_chain_id: `0x${"aa".repeat(32)}`, status: "active", expires_at: "2020-01-01T00:00:00Z" }],
    ["revoked", { id: "share-1", user_id: PATIENT_USER, share_chain_id: `0x${"aa".repeat(32)}`, status: "revoked", expires_at: FUTURE }],
  ])("rejects a %s share", async (_label, share) => {
    const fake = setup({ share });
    expect((await add()).status).toBe(410);
    expect(chain.registerEntry).not.toHaveBeenCalled();
    expect(fake.storageCalls).toHaveLength(0);
  });

  it("denies a share the contract reports inactive", async () => {
    vi.mocked(chain.isShareActive).mockResolvedValue(false);
    const fake = setup();
    expect((await add()).status).toBe(410);
    expect(chain.registerEntry).not.toHaveBeenCalled();
    expect(fake.storageCalls).toHaveLength(0);
  });

  it("stores a pending entry for the share owner and anchors only opaque hashes", async () => {
    let inserted: Record<string, unknown> | undefined;
    const fake = setup({
      tables: {
        medical_records: (q) => {
          if (q.has("insert")) {
            inserted = q.arg("insert") as Record<string, unknown>;
            return { data: null };
          }
          if (q.has("update")) return { data: { id: inserted?.id } };
          return { data: null };
        },
      },
    });
    const response = await add();
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual(expect.objectContaining({ status: "pending_patient", tx_hash: "0xentry" }));
    expect(inserted).toEqual(expect.objectContaining({
      user_id: PATIENT_USER,
      added_by_doctor: DOCTOR_USER,
      doctor_verified: true,
      status: "pending_patient",
      doctor: "Dr. Test",
      facility: "Test Clinic",
      file_mime: "text/plain",
    }));
    expect(fake.storageCalls[0].args[0]).toMatch(new RegExp(`^${PATIENT_USER}/.+\\.txt$`));
    expect(chain.registerEntry).toHaveBeenCalledWith(
      patientChainId(PATIENT_USER),
      doctorChainId(DOCTOR_USER),
      inserted?.commitment,
    );
    expect(JSON.stringify(vi.mocked(chain.registerEntry).mock.calls)).not.toContain(ENTRY.diagnosis);
  });

  it("rolls back the uploaded file and record when on-chain anchoring fails", async () => {
    vi.mocked(chain.registerEntry).mockRejectedValue(new Error("RPC private details"));
    let recordId: string | undefined;
    const fake = setup({
      tables: {
        medical_records: (q) => {
          if (q.has("insert")) {
            recordId = (q.arg("insert") as { id: string }).id;
            return { data: null };
          }
          return { data: null };
        },
      },
    });
    const response = await add();
    expect(response.status).toBe(502);
    expect(JSON.stringify(await response.json())).not.toContain("RPC private details");
    expect(fake.ofTable("medical_records").some((q) => q.has("delete") && q.arg("eq", 1) === recordId)).toBe(true);
    expect(fake.storageCalls.map((call) => call.name)).toEqual(["upload", "remove"]);
  });
});

describe("patient review of doctor entries", () => {
  beforeEach(() => {
    vi.stubEnv("ID_SALT", "doctor-entry-test-salt-with-at-least-32");
  });

  function reviewSetup(userId = PATIENT_USER) {
    let status = "pending_patient";
    const entry = {
      id: RECORD_ID,
      user_id: PATIENT_USER,
      status,
      doc_type: "consultation",
      doc_date: "2026-11-28",
      doctor: "Dr. Test",
      facility: "Test Clinic",
      summary: "Diagnosis: Seasonal allergy",
      extracted: { diagnosis_as_written: "Seasonal allergy" },
      tx_hash: "0xentry",
      created_at: FUTURE,
      medications: [],
      lab_results: [],
    };
    const fake = fakeSupabase({
      medical_records: (q) => {
        if (q.has("update")) {
          const userFilter = q.ops.find((op) => op.name === "eq" && op.args[0] === "user_id")?.args[1];
          const statusFilter = q.ops.find((op) => op.name === "eq" && op.args[0] === "status")?.args[1];
          if (entry.user_id !== userId || userFilter !== userId || statusFilter !== "pending_patient" || status !== "pending_patient") return { data: null };
          status = (q.arg("update") as { status: string }).status;
          entry.status = status;
          return { data: { id: RECORD_ID, status } };
        }
        const userFilter = q.ops.find((op) => op.name === "eq" && op.args[0] === "user_id")?.args[1];
        const statusFilter = q.ops.find((op) => op.name === "eq" && op.args[0] === "status")?.args[1];
        return { data: entry.user_id === userId && userFilter === userId && statusFilter === status ? [entry] : [] };
      },
    }, { id: userId, email: "patient@example.com" });
    state.db = fake.client;
    return fake;
  }

  it("accepting makes an entry visible to the owner; declining keeps it hidden", async () => {
    reviewSetup();
    expect((await (await listPending()).json()).entries).toHaveLength(1);
    expect((await review(RECORD_ID, "accept")).status).toBe(200);
    const acceptedRecords = await listRecords(new Request("http://app.test/api/records", { headers: AUTH }), { params: Promise.resolve({}) });
    expect(acceptedRecords.status).toBe(200);
    expect((await acceptedRecords.json()).records).toHaveLength(1);

    reviewSetup();
    expect((await review(RECORD_ID, "decline")).status).toBe(200);
    expect((await (await listPending()).json()).entries).toHaveLength(0);
    const declinedRecords = await listRecords(new Request("http://app.test/api/records", { headers: AUTH }), { params: Promise.resolve({}) });
    expect((await declinedRecords.json()).records).toHaveLength(0);
  });

  it("does not allow another user to review an entry", async () => {
    const fake = reviewSetup(OTHER_USER);
    expect((await review(RECORD_ID, "accept")).status).toBe(404);
    const update = fake.ofTable("medical_records").find((q) => q.has("update"));
    expect(update?.ops.find((op) => op.name === "eq" && op.args[0] === "user_id")?.args[1]).toBe(OTHER_USER);
  });
});
