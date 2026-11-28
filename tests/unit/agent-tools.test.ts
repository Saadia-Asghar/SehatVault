import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeSupabase } from "../helpers/fakeSupabase";
import { DEMO_RECORDS } from "../../scripts/demo-data";

const gen = vi.hoisted(() => vi.fn());
vi.mock("@/lib/gemini", () => ({ ai: () => ({ models: { generateContent: gen } }), MODEL: () => "test-model" }));
vi.mock("@/lib/chain", () => ({ chain: { verifyRecord: vi.fn(), createShare: vi.fn() } }));

import { chain } from "@/lib/chain";
import { runTool } from "@/lib/tools";
import { runAgent } from "@/lib/agent";
import { verifyRecordFile } from "@/lib/records";
import { commitment, sha256Hex, type Hex } from "@/lib/hash";
import type { Ctx } from "@/lib/server";

const LIPID = {
  id: "r-lipid", doc_type: "lab_report", doc_date: "2024-01-08", doctor: "Lab", facility: "Diag", summary: "Lipid profile",
  extracted: { complaint_or_reason: "cholesterol screening" }, uncertain_fields: [], tx_hash: "0x1", created_at: "",
  medications: [], lab_results: [{ test_name: "LDL", value: 162, unit: "mg/dL", ref_range: "<100" }],
};
const LIPID2 = { ...LIPID, id: "r-lipid2", doc_date: "2026-03-10", lab_results: [{ test_name: "LDL", value: 110, unit: "mg/dL", ref_range: null }] };
const RX = {
  ...LIPID, id: "r-rx", doc_type: "prescription", doc_date: "2024-08-09", summary: "Metformin started", extracted: {},
  medications: [{ name: "Metformin", dose: "500 mg", frequency: "Twice daily", duration: null, uncertain: false }], lab_results: [],
};
const ALL = [LIPID2, RX, LIPID];
const DEMO_IDS = DEMO_RECORDS.map((_, index) => `00000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`);
const demoId = (id: string) => DEMO_IDS[DEMO_RECORDS.findIndex((record) => record.id === id)];
const SEEDED_RECORDS = DEMO_RECORDS.map((record, index) => ({
  ...record,
  id: DEMO_IDS[index],
  extracted: { ...record },
  uncertain_fields: record.uncertain_fields,
  tx_hash: null,
  created_at: "",
  medications: record.medications.map((medication) => ({ ...medication, uncertain: false })),
  lab_results: record.lab_results.map((labResult) => ({ ...labResult, uncertain: false })),
}));

function ctxWith(records = ALL): Ctx {
  const fake = fakeSupabase({
    medical_records: (q) => {
      const ids = q.arg("in", 1) as string[] | undefined;
      return { data: ids ? records.filter((r) => ids.includes(r.id)) : records };
    },
  });
  return { db: fake.client as unknown as Ctx["db"], userId: "u1", patientId: "0x00" as Hex, email: null };
}

function ctxWithDemo(): Ctx {
  const fake = fakeSupabase({
    medical_records: (q) => {
      const ids = q.ops.find((op) => op.name === "in" && op.args[0] === "id")?.args[1] as string[] | undefined;
      return { data: ids ? SEEDED_RECORDS.filter((record) => ids.includes(record.id)) : SEEDED_RECORDS };
    },
  });
  return { db: fake.client as unknown as Ctx["db"], userId: "u1", patientId: "0x00" as Hex, email: null };
}

describe("agent tools", () => {
  beforeEach(() => {
    gen.mockReset();
  });

  it("search_records matches keywords across fields", async () => {
    const r = (await runTool("search_records", { query: "metformin" }, ctxWith())) as { records: { id: string }[] };
    expect(r.records.map((x) => x.id)).toEqual(["r-rx"]);
  });

  it("finds both gastritis episodes with different doctors in the seed data", async () => {
    const result = (await runTool("search_records", { query: "stomach" }, ctxWithDemo())) as {
      records: { id: string; doctor: string; diagnosis_as_written: string | null }[];
    };
    const gastritis = result.records.filter((record) => /gastritis/i.test(record.diagnosis_as_written ?? ""));

    expect(gastritis).toHaveLength(2);
    expect(gastritis.map((record) => record.doctor)).toEqual([
      "Dr. Farah Siddiqui (fictional)",
      "Dr. Nadia Hussain (fictional)",
    ]);
  });

  it("lists the 2025 antibiotic and identifies the latest antibiotic date", async () => {
    const medications = (await runTool("list_medications", {
      from: "2025-01-01",
      to: "2025-12-31",
    }, ctxWithDemo())) as { name: string; date: string; record_id: string }[];
    expect(medications.some((medication) => medication.name === "Azithromycin")).toBe(true);

    const allMedications = (await runTool("list_medications", {}, ctxWithDemo())) as typeof medications;
    const antibiotics = allMedications
      .filter((medication) => /augmentin|azithromycin/i.test(medication.name))
      .sort((a, b) => a.date.localeCompare(b.date));
    expect(antibiotics[antibiotics.length - 1]).toEqual(expect.objectContaining({
      name: "Azithromycin",
      date: "2025-07-14",
      record_id: demoId("demo-2025-azithromycin"),
    }));
  });

  it("compares all three LDL values in date order from the seed data", async () => {
    const result = (await runTool("compare_lab_results", { test_name: "LDL" }, ctxWithDemo())) as {
      values: { value: number; date: string }[];
      comparable: boolean;
    };
    expect(result.values.map((value) => [value.date, value.value])).toEqual([
      ["2023-02-20", 148],
      ["2024-06-12", 162],
      ["2026-09-10", 171],
    ]);
    expect(result.comparable).toBe(true);
  });

  it("includes the allergy and cardiology history in a cited visit brief", async () => {
    const allergyId = demoId("demo-2023-penicillin-sensitivity");
    const cardiologyId = demoId("demo-2025-cardiology");
    gen.mockResolvedValue({
      text: `- Penicillin sensitivity with a mild rash during Augmentin is recorded [rec:${allergyId}].\n- The 2025 cardiology visit noted palpitations and a normal ECG [rec:${cardiologyId}].`,
    });

    const result = (await runTool("generate_visit_brief", {
      specialty: "cardiologist",
      record_ids: [allergyId, cardiologyId],
    }, ctxWithDemo())) as { brief: string; sources: { id: string }[] };

    expect(result.brief).toContain("Penicillin sensitivity");
    expect(result.brief).toContain("normal ECG");
    expect(result.sources.map((source) => source.id)).toEqual([allergyId, cardiologyId]);
    expect(gen.mock.calls[0][0].contents[0].parts[0].text).toContain("palpitations");
  });

  it("search_records excludes pending patient entries", async () => {
    const records = [
      { ...LIPID, status: "confirmed" },
      { ...RX, id: "pending-entry", summary: "Private pending diagnosis", status: "pending_patient" },
    ];
    const fake = fakeSupabase({
      medical_records: (q) => {
        const statusFilter = q.ops.find((op) => op.name === "eq" && op.args[0] === "status")?.args[1];
        const ids = q.ops.find((op) => op.name === "in" && op.args[0] === "id")?.args[1] as string[] | undefined;
        return { data: records.filter((record) => (!statusFilter || record.status === statusFilter) && (!ids || ids.includes(record.id))) };
      },
    });
    const ctx: Ctx = { db: fake.client as unknown as Ctx["db"], userId: "u1", patientId: "0x00" as Hex, email: null };
    const result = await runTool("search_records", { query: "unmatched" }, ctx);
    expect(JSON.stringify(result)).not.toContain("pending-entry");
    await expect(runTool("get_record", { record_id: "pending-entry" }, ctx)).rejects.toMatchObject({ status: 404 });
  });

  it("search_records falls back to the full index when nothing matches", async () => {
    const r = (await runTool("search_records", { query: "zzz", doc_type: "lab_report" }, ctxWith())) as { note?: string; records: unknown[] };
    expect(r.note).toMatch(/No keyword match/);
    expect(r.records).toHaveLength(3);
  });

  it("compare_lab_results orders values over time and flags unit mismatches", async () => {
    const r = (await runTool("compare_lab_results", { test_name: "ldl" }, ctxWith())) as { values: { value: number }[]; comparable: boolean };
    expect(r.values.map((v) => v.value)).toEqual([162, 110]);
    expect(r.comparable).toBe(true);
    const mixed = [LIPID, { ...LIPID2, lab_results: [{ test_name: "LDL", value: 2.8, unit: "mmol/L", ref_range: null }] }];
    expect(((await runTool("compare_lab_results", { test_name: "LDL" }, ctxWith(mixed))) as { comparable: boolean }).comparable).toBe(false);
  });

  it("list_medications respects the date range", async () => {
    const all = (await runTool("list_medications", {}, ctxWith())) as unknown[];
    expect(all).toHaveLength(1);
    expect(await runTool("list_medications", { to: "2024-01-01" }, ctxWith())).toEqual([]);
  });

  it("get_record returns details or 404s", async () => {
    expect(await runTool("get_record", { record_id: "r-rx" }, ctxWith())).toEqual(expect.objectContaining({ id: "r-rx" }));
    await expect(runTool("get_record", { record_id: "nope" }, ctxWith())).rejects.toMatchObject({ status: 404 });
  });

  it("generate_visit_brief cites only the given records", async () => {
    const ids = [DEMO_IDS[4], DEMO_IDS[5]];
    gen.mockResolvedValue({ text: `- LDL was 162 mg/dL and atorvastatin was started [rec:${ids[0]}] [rec:${ids[1]}]` });
    const r = (await runTool("generate_visit_brief", { specialty: "cardiologist", record_ids: ids }, ctxWith([
      { ...LIPID, id: ids[0] },
      { ...RX, id: ids[1] },
    ]))) as { brief: string; sources: unknown[] };
    expect(r.brief).toContain(`[rec:${ids[0]}]`);
    expect(r.sources).toHaveLength(2);
    expect(await runTool("generate_visit_brief", { specialty: "x", record_ids: [] }, ctxWith([]))).toEqual({ error: "No matching records" });
  });

  it("rejects unknown tools", async () => {
    await expect(runTool("create_share", {}, ctxWith())).rejects.toMatchObject({ status: 400 });
  });
});

describe("runAgent", () => {
  beforeEach(() => {
    gen.mockReset();
  });

  const callTurn = (name: string, args: object) => ({ functionCalls: [{ name, args }], candidates: [{ content: { role: "model", parts: [] } }] });

  it("answers directly when no tool is needed", async () => {
    gen.mockResolvedValue({ text: "Hello", functionCalls: [] });
    expect(await runAgent(ctxWith(), "hi", [])).toEqual({ steps: [], answer: "Hello" });
  });

  it("runs tools, then stops for patient approval without sharing anything", async () => {
    const recordId = DEMO_IDS[4];
    gen
      .mockResolvedValueOnce(callTurn("search_records", { query: "cholesterol" }))
      .mockResolvedValueOnce(callTurn("generate_visit_brief", { specialty: "cardiologist", record_ids: [recordId] }))
      .mockResolvedValueOnce({ text: `- Lipid screening recorded [rec:${recordId}]` })
      .mockResolvedValueOnce(callTurn("request_approval", { record_ids: [recordId, "not-mine"], duration_hours: 500, brief: "untrusted brief" }));
    const r = await runAgent(ctxWith([{ ...LIPID, id: recordId }]), "prepare for cardiologist", [{ role: "user", text: "earlier" }]);
    expect(r.steps.map((s) => s.name)).toEqual(["search_records", "generate_visit_brief", "request_approval"]);
    expect(r.approval?.record_ids).toEqual([recordId]); // ids not owned by the patient are dropped
    expect(r.approval?.duration_hours).toBe(168); // clamped to 7 days
    expect(r.approval?.brief).toBe(`- Lipid screening recorded [rec:${recordId}]`);
    expect(chain.createShare).not.toHaveBeenCalled();
  });

  it("accepts a realistic multi-section brief and a citation after the full stop", async () => {
    const recordId = DEMO_IDS[4];
    const brief = [
      "Reason for visit",
      `- Cardiology review of raised LDL [rec:${recordId}]`,
      "Questions the patient may ask",
      "- Is my cholesterol improving?",
    ].join("\n");
    gen
      .mockResolvedValueOnce(callTurn("search_records", { query: "cholesterol" }))
      .mockResolvedValueOnce(callTurn("generate_visit_brief", { specialty: "cardiologist", record_ids: [recordId] }))
      .mockResolvedValueOnce({ text: brief })
      .mockResolvedValueOnce(callTurn("request_approval", { record_ids: [recordId], duration_hours: 24 }));
    const r = await runAgent(ctxWith([{ ...LIPID, id: recordId }]), "prepare for cardiologist", []);
    expect(r.approval?.brief).toBe(brief);
    expect(gen).toHaveBeenCalledTimes(4); // no citation retry needed

    gen.mockReset();
    gen
      .mockResolvedValueOnce(callTurn("search_records", { query: "blood test" }))
      .mockResolvedValueOnce({ text: `Your last lipid test was on 8 January 2024. [rec:${recordId}]`, functionCalls: [] });
    const answer = await runAgent(ctxWith([{ ...LIPID, id: recordId }]), "When was my last blood test?", []);
    expect(answer.sources?.map((s) => s.id)).toEqual([recordId]);
    expect(gen).toHaveBeenCalledTimes(2);
  });

  it("reports failing tools as failed steps and keeps going", async () => {
    gen.mockResolvedValueOnce(callTurn("get_record", { record_id: "missing" })).mockResolvedValueOnce({ text: "I couldn't find that in your uploaded records.", functionCalls: [] });
    const r = await runAgent(ctxWith(), "q", []);
    expect(r.steps[0]).toEqual(expect.objectContaining({ name: "get_record", ok: false }));
    expect(r.answer).toMatch(/couldn't find/);
  });

  it("retries an uncited factual answer once", async () => {
    const id = demoId("demo-2023-gastritis");
    gen
      .mockResolvedValueOnce(callTurn("search_records", { query: "stomach" }))
      .mockResolvedValueOnce({ text: "Dr. Farah Siddiqui treated the stomach pain in May 2023.", functionCalls: [] })
      .mockResolvedValueOnce({ text: `Dr. Farah Siddiqui treated the stomach pain in May 2023 [rec:${id}].`, functionCalls: [] });
    const result = await runAgent(ctxWithDemo(), "Which doctor treated my stomach problem?", []);
    expect(result.answer).toContain(`[rec:${id}]`);
    expect(result.sources).toEqual([expect.objectContaining({ id, doctor: "Dr. Farah Siddiqui (fictional)" })]);
    expect(gen).toHaveBeenCalledTimes(3);
  });

  it("rejects a factual answer that remains uncited after one retry", async () => {
    gen
      .mockResolvedValueOnce(callTurn("search_records", { query: "stomach" }))
      .mockResolvedValueOnce({ text: "Dr. Farah treated your stomach pain.", functionCalls: [] })
      .mockResolvedValueOnce({ text: "The visit was in February 2023.", functionCalls: [] });
    const result = await runAgent(ctxWithDemo(), "Which doctor treated my stomach problem?", []);
    expect(result.answer).toBe("I couldn't verify sources for that answer. Please try again.");
    expect(gen).toHaveBeenCalledTimes(3);
  });

  it("answers the stomach question from the demo seed with its source", async () => {
    const id = demoId("demo-2023-gastritis");
    gen
      .mockResolvedValueOnce(callTurn("search_records", { query: "stomach" }))
      .mockResolvedValueOnce({ text: `Dr. Farah Siddiqui treated the stomach pain in May 2023 [rec:${id}].`, functionCalls: [] });
    const result = await runAgent(ctxWithDemo(), "Which doctor treated my stomach problem?", []);
    expect(result.answer).toContain("Dr. Farah Siddiqui");
    expect(result.sources?.map((source) => source.id)).toEqual([id]);
  });

  it("answers the antibiotic question from the demo seed", async () => {
    const id = demoId("demo-2025-azithromycin");
    gen
      .mockResolvedValueOnce(callTurn("list_medications", {}))
      .mockResolvedValueOnce({ text: `The latest antibiotic documented is Azithromycin, prescribed on 14 July 2025 [rec:${id}].`, functionCalls: [] });
    const result = await runAgent(ctxWithDemo(), "When did I last take antibiotics?", []);
    expect(result.answer).toContain("14 July 2025");
    expect(result.sources?.map((source) => source.id)).toEqual([id]);
  });

  it("answers the 2024 medicines question in Roman Urdu with citations", async () => {
    const vitaminId = demoId("demo-2024-vitamin-d-prescription");
    gen
      .mockResolvedValueOnce(callTurn("list_medications", { from: "2024-01-01", to: "2024-12-31" }))
      .mockResolvedValueOnce({
        text: `2024 mein aap ke record mein Cholecalciferol darj hai [rec:${vitaminId}].`,
        functionCalls: [],
      });
    const result = await runAgent(ctxWithDemo(), "What medicines was I on in 2024?", []);
    expect(result.answer).toContain("Cholecalciferol");
    expect(result.sources?.map((source) => source.id)).toEqual([vitaminId]);
  });

  it("uses the required not-found answer for a 2019 MRI absent from the demo seed", async () => {
    gen
      .mockResolvedValueOnce(callTurn("search_records", { query: "2019 MRI result" }))
      .mockResolvedValueOnce({ text: "I couldn't find that in your uploaded records.", functionCalls: [] });
    const result = await runAgent(ctxWithDemo(), "What was my 2019 MRI result?", []);
    expect(result.answer).toBe("I couldn't find that in your uploaded records.");
    expect(result.sources).toBeUndefined();
  });

  it("stops after the step limit", async () => {
    gen.mockResolvedValue(callTurn("list_medications", {}));
    const r = await runAgent(ctxWith(), "loop", []);
    expect(r.answer).toMatch(/stopped after several steps/);
    expect(gen).toHaveBeenCalledTimes(8);
  });
});

describe("verifyRecordFile", () => {
  const salt = ("0x" + "11".repeat(32)) as Hex;
  const stored = commitment(sha256Hex(Buffer.from("file")), salt); // fake storage download returns "file"
  const ctx = (): Ctx => ({
    db: fakeSupabase({ medical_records: () => ({ data: { id: "r1", file_path: "u1/r1.png", record_salt: salt, commitment: stored, tx_hash: "0x9" } }) }).client as unknown as Ctx["db"],
    userId: "u1",
    patientId: "0x00" as Hex,
    email: null,
  });

  beforeEach(() => {
    vi.mocked(chain.verifyRecord).mockReset().mockResolvedValue(true);
  });

  it("confirms the stored file is intact and on-chain", async () => {
    expect(await verifyRecordFile(ctx(), "r1")).toEqual(expect.objectContaining({ intact: true, anchoredOnChain: true, checked: "stored file" }));
  });

  it("detects a modified copy", async () => {
    expect(await verifyRecordFile(ctx(), "r1", Buffer.from("edited"))).toEqual(expect.objectContaining({ intact: false, checked: "uploaded file" }));
  });

  it("reports unknown chain status when the RPC fails", async () => {
    vi.mocked(chain.verifyRecord).mockImplementation(async () => {
      throw new Error("rpc");
    });
    expect((await verifyRecordFile(ctx(), "r1")).anchoredOnChain).toBeNull();
  });
});
