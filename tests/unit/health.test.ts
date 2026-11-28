import { describe, expect, it } from "vitest";
import { currentMedicines, labTrends } from "@/lib/health";
import type { RecordRow } from "@/lib/types";

const rec = (over: Partial<RecordRow>): RecordRow => ({
  id: over.id ?? "r",
  doc_type: "lab_report",
  doc_date: "2024-01-01",
  doctor: null,
  facility: null,
  doctor_verified: false,
  summary: null,
  uncertain_fields: null,
  tx_hash: null,
  medications: [],
  lab_results: [],
  ...over,
});

const RECORDS: RecordRow[] = [
  rec({ id: "a", doc_date: "2024-08-05", lab_results: [{ test_name: "HbA1c", value: 8.2, unit: "%" }] }),
  rec({ id: "b", doc_date: "2025-02-12", lab_results: [{ test_name: "HbA1c", value: 7.5, unit: "%" }, { test_name: "LDL", value: 128, unit: "mg/dL" }] }),
  rec({ id: "c", doc_date: "2026-03-10", lab_results: [{ test_name: "hba1c", value: 7.1, unit: "%" }, { test_name: "LDL", value: 110, unit: "mg/dL" }] }),
  rec({ id: "d", doc_date: "2024-01-08", lab_results: [{ test_name: "LDL", value: 162, unit: "mg/dL" }, { test_name: "HDL", value: 44, unit: "mg/dL" }] }),
  rec({ id: "e", doc_date: "2022-09-02", lab_results: [{ test_name: "Platelets", value: null, unit: "x10^9/L" }] }),
];

describe("labTrends", () => {
  it("returns the most-recorded tests, oldest to newest, matching names case-insensitively", () => {
    const trends = labTrends(RECORDS);
    expect(trends.map((t) => t.test)).toEqual(["HbA1c", "LDL"]);
    expect(trends[0].points.map((p) => p.value)).toEqual([8.2, 7.5, 7.1]);
    expect(trends[0].latest).toEqual({ value: 7.1, date: "2026-03-10", recordId: "c" });
    expect(trends[1].points.map((p) => p.value)).toEqual([162, 128, 110]);
  });

  it("keeps only the last three readings and skips empty values", () => {
    const extra = rec({ id: "f", doc_date: "2027-01-01", lab_results: [{ test_name: "HbA1c", value: 6.9, unit: "%" }] });
    const [hba1c] = labTrends([...RECORDS, extra]);
    expect(hba1c.points.map((p) => p.value)).toEqual([7.5, 7.1, 6.9]);
    expect(labTrends(RECORDS, 5).some((t) => t.test === "Platelets")).toBe(false);
  });

  it("does not mix readings recorded in different units", () => {
    const mixed = rec({ id: "g", doc_date: "2026-05-01", lab_results: [{ test_name: "HbA1c", value: 54, unit: "mmol/mol" }] });
    const [hba1c] = labTrends([...RECORDS, mixed]);
    expect(hba1c.unit).toBe("%");
    expect(hba1c.points.every((p) => p.value < 20)).toBe(true);
  });

  it("returns an empty list when there are no lab results", () => {
    expect(labTrends([rec({ id: "x" })])).toEqual([]);
  });
});

describe("currentMedicines", () => {
  it("lists the medicines on the most recent prescription", () => {
    const rx = (id: string, date: string, names: string[]) =>
      rec({ id, doc_type: "prescription", doc_date: date, medications: names.map((name) => ({ name, dose: null, frequency: null, duration: null })) });
    const result = currentMedicines([rx("old", "2024-01-15", ["Atorvastatin"]), rx("new", "2026-10-07", ["Metformin", "Atorvastatin"])]);
    expect(result).toEqual({ names: ["Metformin", "Atorvastatin"], date: "2026-10-07" });
  });

  it("returns null when there is no prescription with medicines", () => {
    expect(currentMedicines(RECORDS)).toBeNull();
  });
});
