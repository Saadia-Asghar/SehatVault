import type { RecordRow } from "./types";

export type TrendPoint = { value: number; date: string; recordId: string };
export type LabTrend = { test: string; unit: string; points: TrendPoint[]; latest: TrendPoint };

const MAX_POINTS = 3;

/** The unit used most often; on a tie, the one used most recently. Readings must be sorted oldest first. */
function mostCommonUnit(readings: readonly { unit: string }[]): string {
  const counts = new Map<string, number>();
  readings.forEach((r) => counts.set(r.unit, (counts.get(r.unit) ?? 0) + 1));
  return [...readings].reverse().reduce((best, r) => ((counts.get(r.unit) ?? 0) > (counts.get(best) ?? 0) ? r.unit : best), readings[readings.length - 1].unit);
}

/**
 * The lab tests recorded most often, each with its last few readings (oldest first).
 * Test names match case-insensitively; readings in a less common unit are left out
 * so a trend never mixes, for example, % and mmol/mol.
 */
export function labTrends(records: readonly RecordRow[], limit = 2): LabTrend[] {
  const byTest = new Map<string, { test: string; readings: (TrendPoint & { unit: string })[] }>();
  for (const record of records) {
    if (!record.doc_date) continue;
    for (const lab of record.lab_results) {
      if (lab.value === null || !Number.isFinite(lab.value)) continue;
      const key = lab.test_name.trim().toLowerCase();
      const entry = byTest.get(key) ?? { test: lab.test_name.trim(), readings: [] };
      byTest.set(key, {
        test: entry.test,
        readings: [...entry.readings, { value: lab.value, date: record.doc_date, recordId: record.id, unit: lab.unit ?? "" }],
      });
    }
  }

  return [...byTest.values()]
    .map(({ test, readings }) => {
      const sorted = [...readings].sort((a, b) => a.date.localeCompare(b.date));
      const unit = mostCommonUnit(sorted);
      const points = sorted
        .filter((r) => r.unit === unit)
        .slice(-MAX_POINTS)
        .map(({ value, date, recordId }) => ({ value, date, recordId }));
      return { test, unit, points, latest: points[points.length - 1], count: sorted.length };
    })
    .sort((a, b) => b.count - a.count || b.latest.date.localeCompare(a.latest.date))
    .slice(0, limit)
    .map(({ test, unit, points, latest }) => ({ test, unit, points, latest }));
}

/** Medicines on the most recent prescription, which is what the patient is most likely taking now. */
export function currentMedicines(records: readonly RecordRow[]): { names: string[]; date: string } | null {
  const latest = records
    .filter((r) => r.doc_type === "prescription" && r.doc_date && r.medications.length > 0)
    .sort((a, b) => (b.doc_date ?? "").localeCompare(a.doc_date ?? ""))[0];
  if (!latest?.doc_date) return null;
  return { names: latest.medications.map((m) => m.name), date: latest.doc_date };
}
