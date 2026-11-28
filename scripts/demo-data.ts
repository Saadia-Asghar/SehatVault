/**
 * Synthetic demo history for Ayesha Khan, age 34, Islamabad.
 * Names, facilities, clinical details, and documents are fictional and for demonstration only.
 */
export type DemoMed = { name: string; dose: string | null; frequency: string | null; duration: string | null };
export type DemoLab = { test_name: string; value: number; unit: string; ref_range: string | null };
export type DemoRecord = {
  id: string;
  doc_type: "prescription" | "lab_report" | "discharge" | "consultation" | "other";
  doc_date: string;
  doctor: string;
  facility: string;
  complaint_or_reason: string | null;
  diagnosis_as_written: string | null;
  follow_up: string | null;
  summary: string;
  medications: DemoMed[];
  lab_results: DemoLab[];
  uncertain_fields: string[];
};

const med = (name: string, dose: string, frequency: string, duration: string | null = null): DemoMed => ({
  name, dose, frequency, duration,
});
const lab = (test_name: string, value: number, unit: string, ref_range: string | null = null): DemoLab => ({
  test_name, value, unit, ref_range,
});

const GP = { doctor: "Dr. Sana Malik (fictional)", facility: "Demo Crescent Family Clinic (fictional)" };
const LAB = { doctor: "Demo Pathology Unit (fictional)", facility: "Demo Islamabad Diagnostics (fictional)" };
const PHYS = { doctor: "Dr. Imran Qureshi (fictional)", facility: "Demo Capital Medical Centre (fictional)" };

export const DEMO_RECORDS: DemoRecord[] = [
  {
    id: "demo-2022-vitamin-d-baseline", doc_type: "lab_report", doc_date: "2022-04-04", ...LAB,
    complaint_or_reason: "Routine fatigue review", diagnosis_as_written: "Low vitamin D", follow_up: "Discuss supplementation at clinic review",
    summary: "Synthetic baseline test: vitamin D was 12 ng/mL, below the sample reference range.",
    medications: [], lab_results: [lab("Vitamin D", 12, "ng/mL", "30-100")], uncertain_fields: [],
  },
  {
    id: "demo-2022-vitamin-d-prescription", doc_type: "prescription", doc_date: "2022-04-10", ...GP,
    complaint_or_reason: "Low vitamin D on screening", diagnosis_as_written: "Vitamin D deficiency", follow_up: "Repeat vitamin D level in about two years",
    summary: "Synthetic prescription for a vitamin D supplement after the low baseline result.",
    medications: [med("Cholecalciferol", "2000 IU", "Once daily with food", "12 weeks")], lab_results: [], uncertain_fields: [],
  },
  {
    id: "demo-2022-flu-vaccination", doc_type: "other", doc_date: "2022-10-12", ...GP,
    complaint_or_reason: "Seasonal vaccination", diagnosis_as_written: "Influenza vaccination record", follow_up: null,
    summary: "Synthetic vaccination record documenting a seasonal influenza vaccine.",
    medications: [], lab_results: [], uncertain_fields: [],
  },
  {
    id: "demo-2023-ldl-148", doc_type: "lab_report", doc_date: "2023-02-20", ...LAB,
    complaint_or_reason: "Routine lipid screening", diagnosis_as_written: null, follow_up: "Repeat lipid profile at the next annual review",
    summary: "Synthetic lipid panel; LDL cholesterol measured 148 mg/dL.",
    medications: [], lab_results: [lab("LDL", 148, "mg/dL", "<100")], uncertain_fields: [],
  },
  {
    id: "demo-2023-augmentin-course", doc_type: "prescription", doc_date: "2023-03-02", ...PHYS,
    complaint_or_reason: "Sinus symptoms", diagnosis_as_written: "Acute sinus infection (as written)", follow_up: "Review if symptoms persist",
    summary: "Synthetic five-day Augmentin (amoxicillin-clavulanate) antibiotic course.",
    medications: [med("Augmentin (amoxicillin-clavulanate)", "625 mg", "Twice daily", "5 days")], lab_results: [], uncertain_fields: [],
  },
  {
    id: "demo-2023-penicillin-sensitivity", doc_type: "other", doc_date: "2023-03-12", ...GP,
    complaint_or_reason: "Mild rash during a recent antibiotic course", diagnosis_as_written: "Penicillin sensitivity; mild rash reported with Augmentin",
    follow_up: "Mention this sensitivity to clinicians before future prescriptions",
    summary: "Synthetic allergy note: mild rash reported during the March 2023 Augmentin course; penicillin sensitivity flagged for clinician review.",
    medications: [], lab_results: [], uncertain_fields: [],
  },
  {
    id: "demo-2023-gastritis", doc_type: "prescription", doc_date: "2023-05-19", doctor: "Dr. Farah Siddiqui (fictional)",
    facility: "Demo Margalla Digestive Clinic (fictional)", complaint_or_reason: "Stomach pain and burning after meals",
    diagnosis_as_written: "Gastritis", follow_up: "Review in four weeks if symptoms continue",
    summary: "First recorded gastritis episode with stomach discomfort after meals; omeprazole and an antacid were prescribed.",
    medications: [
      med("Omeprazole", "20 mg", "Once daily before breakfast", "4 weeks"),
      med("Aluminium hydroxide antacid", "10 mL", "After meals as needed", "2 weeks"),
    ],
    lab_results: [], uncertain_fields: [],
  },
  {
    id: "demo-2023-abdominal-imaging", doc_type: "other", doc_date: "2023-10-12", ...PHYS,
    complaint_or_reason: "Abdominal ultrasound requested for routine follow-up", diagnosis_as_written: "No acute finding reported",
    follow_up: "Review the report with the ordering clinician",
    summary: "Synthetic imaging report: abdominal ultrasound with no acute finding described.",
    medications: [], lab_results: [], uncertain_fields: ["diagnosis_as_written"],
  },
  {
    id: "demo-2024-ldl-162-vitamin-d", doc_type: "lab_report", doc_date: "2024-06-12", ...LAB,
    complaint_or_reason: "Annual lipid and vitamin review", diagnosis_as_written: null, follow_up: "Discuss both results at routine review",
    summary: "Synthetic follow-up panel; LDL measured 162 mg/dL and vitamin D improved to 24 ng/mL.",
    medications: [],
    lab_results: [
      lab("LDL", 162, "mg/dL", "<100"),
      lab("Vitamin D", 24, "ng/mL", "30-100"),
    ],
    uncertain_fields: [],
  },
  {
    id: "demo-2024-vitamin-d-prescription", doc_type: "prescription", doc_date: "2024-06-18", ...GP,
    complaint_or_reason: "Vitamin D remains below the sample reference range", diagnosis_as_written: "Vitamin D insufficiency",
    follow_up: "Continue supplement and repeat the test at the next annual review",
    summary: "Synthetic repeat supplement course after vitamin D improved but remained below the sample reference range.",
    medications: [med("Cholecalciferol", "2000 IU", "Once daily with food", "12 weeks")], lab_results: [], uncertain_fields: [],
  },
  {
    id: "demo-2024-imaging-check", doc_type: "other", doc_date: "2024-10-20", ...PHYS,
    complaint_or_reason: "Follow-up imaging requested by the clinic", diagnosis_as_written: "No acute finding reported",
    follow_up: "Image interpretation should be checked with the ordering clinician",
    summary: "Synthetic ultrasound follow-up sheet; the report should be discussed with the ordering clinician.",
    medications: [], lab_results: [], uncertain_fields: [],
  },
  {
    id: "demo-2025-cardiology", doc_type: "consultation", doc_date: "2025-02-11",
    doctor: "Dr. Hira Ahmed (fictional)", facility: "Demo Capital Heart Clinic (fictional)",
    complaint_or_reason: "Intermittent palpitations for two weeks", diagnosis_as_written: "ECG: normal sinus rhythm",
    follow_up: "Return if palpitations recur or worsen",
    summary: "Synthetic cardiology consultation for palpitations; ECG was recorded as normal sinus rhythm.",
    medications: [], lab_results: [], uncertain_fields: [],
  },
  {
    id: "demo-2025-gastritis", doc_type: "prescription", doc_date: "2025-03-08",
    doctor: "Dr. Nadia Hussain (fictional)", facility: "Demo Blue Area Digestive Clinic (fictional)",
    complaint_or_reason: "Recurring stomach pain and burning after meals", diagnosis_as_written: "Gastritis, recurrence",
    follow_up: "Review in four weeks if symptoms continue",
    summary: "Second gastritis episode, managed by a different fictional doctor; omeprazole and an antacid were prescribed.",
    medications: [
      med("Omeprazole", "20 mg", "Once daily before breakfast", "4 weeks"),
      med("Aluminium hydroxide antacid", "10 mL", "After meals as needed", "2 weeks"),
    ],
    lab_results: [], uncertain_fields: [],
  },
  {
    id: "demo-2025-azithromycin", doc_type: "prescription", doc_date: "2025-07-14", ...PHYS,
    complaint_or_reason: "Persistent cough assessed at clinic", diagnosis_as_written: "Respiratory infection (as written)",
    follow_up: "Review if symptoms persist after the course",
    summary: "Synthetic three-day azithromycin antibiotic course; this is the latest antibiotic entry in the sample history.",
    medications: [med("Azithromycin", "500 mg", "Once daily", "3 days")], lab_results: [], uncertain_fields: [],
  },
  {
    id: "demo-2025-discharge", doc_type: "discharge", doc_date: "2025-11-03",
    doctor: "Dr. Kamran Baig (fictional)", facility: "Demo Islamabad Community Hospital (fictional)",
    complaint_or_reason: "Short admission for dehydration", diagnosis_as_written: "Acute viral gastroenteritis (sample discharge diagnosis)",
    follow_up: "Clinic follow-up in about one week; date is unclear on the sample note",
    summary: "Synthetic discharge summary after brief observation and oral rehydration for dehydration.",
    medications: [med("Oral rehydration salts", "1 sachet", "After loose stools", "As needed")],
    lab_results: [], uncertain_fields: ["follow_up"],
  },
  {
    id: "demo-2026-vaccination", doc_type: "other", doc_date: "2026-02-12", ...GP,
    complaint_or_reason: "Routine seasonal vaccination", diagnosis_as_written: "Influenza vaccination record",
    follow_up: null, summary: "Synthetic vaccination record documenting the 2026 seasonal influenza vaccine.",
    medications: [], lab_results: [], uncertain_fields: [],
  },
  {
    id: "demo-2026-ldl-171-vitamin-d-29", doc_type: "lab_report", doc_date: "2026-09-10", ...LAB,
    complaint_or_reason: "Annual lipid and vitamin review", diagnosis_as_written: null,
    follow_up: "Discuss results at the next routine appointment",
    summary: "Synthetic follow-up panel; LDL measured 171 mg/dL and vitamin D improved to 29 ng/mL.",
    medications: [],
    lab_results: [
      lab("LDL", 171, "mg/dL", "<100"),
      lab("Vitamin D", 29, "ng/mL", "30-100"),
    ],
    uncertain_fields: [],
  },
  {
    id: "demo-2026-chest-imaging", doc_type: "other", doc_date: "2026-10-14", ...PHYS,
    complaint_or_reason: "Imaging requested after a routine check", diagnosis_as_written: "Chest X-ray: no acute finding reported",
    follow_up: "Discuss report during the next clinic visit",
    summary: "Synthetic chest imaging report with no acute finding described.",
    medications: [], lab_results: [], uncertain_fields: [],
  },
];

const esc = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function documentTitle(r: DemoRecord) {
  if (r.doc_type === "discharge") return "DISCHARGE SUMMARY";
  if (r.doc_type === "other" && /vaccin/i.test(r.summary)) return "VACCINATION RECORD";
  if (r.doc_type === "other" && /imaging|ultrasound|x-ray/i.test(`${r.summary} ${r.diagnosis_as_written ?? ""}`)) return "IMAGING REPORT";
  return r.doc_type.replace("_", " ").toUpperCase();
}

function wrap(value: string, maxLength: number) {
  const words = value.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    if (line && `${line} ${word}`.length > maxLength) {
      lines.push(line);
      line = word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** Render a clearly synthetic document sheet; sharp rasterizes this SVG for the seed and sample assets. */
export function renderDocumentSvg(r: DemoRecord, patient = "Ayesha Khan, 34 (fictional)"): string {
  const type = documentTitle(r);
  const top = [
    `Date: ${r.doc_date}`,
    `Patient: ${patient} | Islamabad (fictional)`,
    `Doctor: ${r.doctor}`,
  ];
  const diagnosis = r.diagnosis_as_written ? wrap(r.diagnosis_as_written, 58) : [];
  const summary = wrap(r.summary, 58);
  const followUp = r.follow_up ? wrap(`Follow-up: ${r.follow_up}`, 58) : [];
  const rows: string[] = [];
  let y = Math.max(500, 462 + Math.max(diagnosis.length, 1) * 32);

  if (r.medications.length) {
    rows.push(`<text x="64" y="${y}" class="section">MEDICINES</text>`);
    y += 40;
    rows.push(`<text x="70" y="${y}" class="small">Medicine</text><text x="370" y="${y}" class="small">Dose</text><text x="520" y="${y}" class="small">Directions</text>`);
    y += 18;
    for (const m of r.medications) {
      const medicine = wrap(m.name, 24);
      const dose = wrap(m.dose ?? "", 12);
      const directions = wrap([m.frequency, m.duration].filter(Boolean).join(", "), 28);
      const lineCount = Math.max(medicine.length, dose.length, directions.length, 1);
      for (let i = 0; i < lineCount; i++) {
        const baseline = y + 28 + i * 27;
        if (medicine[i]) rows.push(`<text x="70" y="${baseline}" class="hand">${esc(medicine[i])}</text>`);
        if (dose[i]) rows.push(`<text x="370" y="${baseline}" class="hand">${esc(dose[i])}</text>`);
        if (directions[i]) rows.push(`<text x="520" y="${baseline}" class="hand">${esc(directions[i])}</text>`);
      }
      y += lineCount * 27 + 18;
      rows.push(`<path d="M64 ${y} H836" class="rule"/>`);
    }
    y += 28;
  }

  if (r.lab_results.length) {
    rows.push(`<text x="64" y="${y}" class="section">LAB RESULTS</text>`);
    y += 40;
    rows.push(`<text x="70" y="${y}" class="small">Test</text><text x="420" y="${y}" class="small">Result</text><text x="610" y="${y}" class="small">Reference</text>`);
    y += 18;
    for (const result of r.lab_results) {
      const testName = wrap(result.test_name, 28);
      const value = wrap(`${result.value} ${result.unit}`, 16);
      const reference = wrap(result.ref_range ?? "", 20);
      const lineCount = Math.max(testName.length, value.length, reference.length, 1);
      for (let i = 0; i < lineCount; i++) {
        const baseline = y + 28 + i * 27;
        if (testName[i]) rows.push(`<text x="70" y="${baseline}" class="hand">${esc(testName[i])}</text>`);
        if (value[i]) rows.push(`<text x="420" y="${baseline}" class="hand">${esc(value[i])}</text>`);
        if (reference[i]) rows.push(`<text x="610" y="${baseline}" class="hand">${esc(reference[i])}</text>`);
      }
      y += lineCount * 27 + 18;
      rows.push(`<path d="M64 ${y} H836" class="rule"/>`);
    }
    y += 28;
  }

  if (!r.medications.length && !r.lab_results.length) {
    rows.push(`<text x="64" y="${y}" class="section">CLINICAL NOTE</text>`);
    y += 42;
  }
  summary.forEach((line) => {
    rows.push(`<text x="70" y="${y}" class="hand">${esc(line)}</text>`);
    y += 32;
  });
  followUp.forEach((line) => {
    rows.push(`<text x="70" y="${y + 12}" class="hand">${esc(line)}</text>`);
    y += 32;
  });
  if (r.uncertain_fields.length) {
    rows.push(`<text x="64" y="${Math.min(y + 28, 1060)}" class="check">PLEASE CHECK: ${esc(r.uncertain_fields.join(", "))}</text>`);
  }

  const meta = top.map((line, index) =>
    `<text x="64" y="${270 + index * 42}" class="meta">${esc(line)}</text>`,
  ).join("");
  const diagnosisBlock = diagnosis.map((line, index) =>
    `<text x="70" y="${430 + index * 32}" class="hand">${esc(line)}</text>`,
  ).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1200" viewBox="0 0 900 1200">
<rect width="900" height="1200" fill="#fffdf7"/>
<rect x="28" y="28" width="844" height="1144" rx="8" fill="none" stroke="#d7d2c5" stroke-width="2"/>
<rect x="28" y="28" width="844" height="178" rx="8" fill="#087f75"/>
<text x="64" y="70" class="banner">SAMPLE - FICTIONAL DATA</text>
<text x="64" y="124" class="facility">${esc(r.facility)}</text>
<text x="64" y="168" class="doctype">${esc(type)}</text>
${meta}
<text x="64" y="386" class="section">ASSESSMENT</text>
${diagnosisBlock || `<text x="70" y="430" class="hand">No diagnosis written on this synthetic document.</text>`}
${rows.join("")}
<text x="450" y="700" class="watermark" transform="rotate(-31 450 700)">SAMPLE</text>
<path d="M64 1100 H836" class="rule"/>
<text x="64" y="1138" class="footer">Synthetic demo document. No real patient or provider data. Not for clinical use.</text>
<style>
.banner{font:700 23px Arial,sans-serif;fill:#fff;letter-spacing:1.5px}
.facility{font:700 32px Arial,sans-serif;fill:#fff}
.doctype{font:600 20px Arial,sans-serif;fill:#d9f5f1}
.meta{font:20px Arial,sans-serif;fill:#334155}
.section{font:700 20px Arial,sans-serif;fill:#087f75;letter-spacing:1px}
.small{font:700 15px Arial,sans-serif;fill:#64748b}
.hand{font:20px 'Segoe Print','Bradley Hand','Comic Sans MS',cursive;fill:#243b53}
.check{font:700 18px Arial,sans-serif;fill:#9a3412}
.watermark{font:700 116px Arial,sans-serif;fill:#e11d48;fill-opacity:.09;text-anchor:middle}
.footer{font:14px Arial,sans-serif;fill:#64748b}
.rule{stroke:#dbe4e8;stroke-width:1}
</style>
</svg>`;
}
