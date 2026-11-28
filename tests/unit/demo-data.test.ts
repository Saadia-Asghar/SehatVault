import { describe, expect, it } from "vitest";
import sharp from "sharp";
import { DEMO_RECORDS } from "../../scripts/demo-data";
import { renderDocumentPng } from "../../scripts/document-image";
import { parseExtraction } from "@/lib/validate";

describe("demo seed dataset", () => {
  it("contains 16-20 chronologically ordered records from 2022 through 2026", () => {
    expect(DEMO_RECORDS.length).toBeGreaterThanOrEqual(16);
    expect(DEMO_RECORDS.length).toBeLessThanOrEqual(20);
    expect(DEMO_RECORDS[0].doc_date.startsWith("2022")).toBe(true);
    expect(DEMO_RECORDS[DEMO_RECORDS.length - 1].doc_date.startsWith("2026")).toBe(true);
    expect(DEMO_RECORDS.map((record) => record.doc_date)).toEqual(
      [...DEMO_RECORDS].map((record) => record.doc_date).sort(),
    );
  });

  it("validates every extraction and uses dates that are not in the future", () => {
    for (const record of DEMO_RECORDS) {
      expect(() => parseExtraction(JSON.stringify(record)), record.id).not.toThrow();
      expect(Date.parse(`${record.doc_date}T00:00:00.000Z`), record.id).toBeLessThanOrEqual(Date.now());
    }
  });

  it("has unique dataset ids", () => {
    const ids = DEMO_RECORDS.map((record) => record.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("contains three values for every repeated lab series, including the rising LDL trend", () => {
    const series = new Map<string, number[]>();
    for (const record of DEMO_RECORDS) {
      for (const result of record.lab_results) {
        const values = series.get(result.test_name) ?? [];
        values.push(result.value);
        series.set(result.test_name, values);
      }
    }

    expect([...series.values()].every((values) => values.length === 3)).toBe(true);
    expect(series.get("LDL")).toEqual([148, 162, 171]);
  });

  it("includes antibiotic history and exactly two records with fields marked for checking", () => {
    expect(DEMO_RECORDS.some((record) =>
      record.medications.some((medication) => /augmentin|azithromycin|antibiotic/i.test(medication.name)),
    )).toBe(true);
    expect(DEMO_RECORDS.filter((record) => record.uncertain_fields.length > 0)).toHaveLength(2);
  });

  it("renders a marked 900x1200 PNG document", async () => {
    const png = await renderDocumentPng(DEMO_RECORDS[0]);
    expect(await sharp(png).metadata()).toEqual(expect.objectContaining({
      format: "png",
      width: 900,
      height: 1200,
    }));
    expect(png.toString("utf8", 1, 4)).toBe("PNG");
  });
});
