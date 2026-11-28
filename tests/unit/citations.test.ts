import { describe, expect, it } from "vitest";
import { citationIds, isFullyCited } from "@/lib/citations";

const A = "4f2c1a9e-1b2c-4d3e-8f90-1234567890ab";
const B = "00000000-0000-4000-8000-000000000002";
const cite = (id: string) => `[rec:${id}]`;

describe("citationIds", () => {
  it("returns lowercased record ids in order", () => {
    expect(citationIds(`x ${cite(A.toUpperCase())} y ${cite(B)}`)).toEqual([A, B]);
  });

  it("ignores malformed citations", () => {
    expect(citationIds("[rec:not-a-uuid] [rec:1234]")).toEqual([]);
  });
});

describe("isFullyCited", () => {
  it("accepts a single cited bullet", () => {
    expect(isFullyCited(`- LDL was 162 mg/dL ${cite(A)}`)).toBe(true);
  });

  it("accepts a brief with section headings, as the brief prompt requests", () => {
    const brief = [
      "Reason for visit",
      `- Cardiology review of raised LDL ${cite(A)}`,
      "",
      "Medications recorded:",
      `- Atorvastatin 10 mg once daily ${cite(B)}`,
    ].join("\n");
    expect(isFullyCited(brief)).toBe(true);
  });

  it("accepts questions the patient may ask without citations", () => {
    const brief = [
      `- LDL 162 mg/dL in January 2024 ${cite(A)}`,
      "Questions the patient may ask",
      "- Should I keep taking atorvastatin?",
    ].join("\n");
    expect(isFullyCited(brief)).toBe(true);
  });

  it("accepts a citation placed after the full stop", () => {
    expect(isFullyCited(`Your last blood test was on 2025-03-02. ${cite(A)}`)).toBe(true);
    expect(isFullyCited(`Metformin was started. ${cite(A)} ${cite(B)} LDL was 110. ${cite(B)}`)).toBe(true);
  });

  it("does not split sentences on common title and Latin abbreviations", () => {
    expect(isFullyCited(`Seen by Mrs. Khan for follow-up ${cite(A)}.`)).toBe(true);
    expect(isFullyCited(`Prof. Ali reviewed tests, e.g. LDL and HbA1c ${cite(A)}.`)).toBe(true);
  });

  it("accepts an intro line ending in a colon", () => {
    expect(isFullyCited(`Here is what I found:\n- LDL 162 ${cite(A)}`)).toBe(true);
  });

  it("accepts the doctor-discussion reminder the system prompt asks for", () => {
    expect(isFullyCited(`Your LDL dropped to 110 mg/dL ${cite(B)}. Please discuss this with your doctor.`)).toBe(true);
  });

  it("accepts Urdu sentences ending with the Urdu full stop", () => {
    expect(isFullyCited(`آپ کا آخری خون کا ٹیسٹ مارچ میں ہوا ${cite(A)}۔ ایل ڈی ایل 110 تھا ${cite(B)}۔`)).toBe(true);
  });

  it("rejects an uncited factual sentence among cited ones", () => {
    expect(isFullyCited(`LDL was 162 ${cite(A)}. Metformin was started in August.`)).toBe(false);
  });

  it("rejects an uncited bullet even when it is short", () => {
    expect(isFullyCited(`Medications recorded\n- Metformin 500 mg`)).toBe(false);
  });

  it("rejects a short uncited line that contains numbers", () => {
    expect(isFullyCited(`LDL 162 mg/dL\n- Atorvastatin ${cite(A)}`)).toBe(false);
  });

  it("rejects text with no citations at all", () => {
    expect(isFullyCited("Reason for visit\nQuestions the patient may ask")).toBe(false);
    expect(isFullyCited("")).toBe(false);
  });

  it("rejects ids outside the allowed set", () => {
    expect(isFullyCited(`LDL 162 ${cite(A)}`, new Set([B]))).toBe(false);
    expect(isFullyCited(`LDL 162 ${cite(A)}`, new Set([A]))).toBe(true);
  });
});
