"use client";
import Link from "next/link";
import { useState } from "react";
import AppShell from "@/components/AppShell";
import { api } from "@/lib/client";
import { shrinkImage } from "@/lib/image";
import type { Extraction, Medication, LabResult } from "@/lib/gemini";

type Phase = "pick" | "reading" | "review" | "saving" | "done";

export default function UploadPage() {
  const [phase, setPhase] = useState<Phase>("pick");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [data, setData] = useState<Extraction | null>(null);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState<{ explorer: string | null; anchorError: string | null } | null>(null);

  async function onPick(picked: File | undefined) {
    if (!picked) return;
    const f = await shrinkImage(picked);
    setFile(f);
    setPreview(f.type.startsWith("image/") ? URL.createObjectURL(f) : null);
    setError("");
    setPhase("reading");
    try {
      const fd = new FormData();
      fd.append("file", f);
      const res = await api<{ extraction: Extraction }>("/api/extract", { method: "POST", body: fd });
      setData(res.extraction);
      setPhase("review");
    } catch (e) {
      setError((e as Error).message);
      setPhase("pick");
    }
  }

  async function save() {
    if (!file || !data) return;
    setPhase("saving");
    setError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("data", JSON.stringify(data));
      const res = await api<{ explorer: string | null; anchorError: string | null }>("/api/records", { method: "POST", body: fd });
      setSaved(res);
      setPhase("done");
    } catch (e) {
      setError((e as Error).message);
      setPhase("review");
    }
  }

  function reset() {
    setPhase("pick");
    setData(null);
    setFile(null);
    setPreview(null);
    setSaved(null);
  }

  const unsure = (field: string) => data?.uncertain_fields.includes(field);
  const set = <K extends keyof Extraction>(k: K, v: Extraction[K]) => setData((d) => (d ? { ...d, [k]: v } : d));
  const setMed = (i: number, patch: Partial<Medication>) =>
    setData((d) => (d ? { ...d, medications: d.medications.map((m, j) => (j === i ? { ...m, ...patch } : m)) } : d));
  const setLab = (i: number, patch: Partial<LabResult>) =>
    setData((d) => (d ? { ...d, lab_results: d.lab_results.map((l, j) => (j === i ? { ...l, ...patch } : l)) } : d));

  return (
    <AppShell title="Scan a paper">
      {error && <p role="alert" className="mb-4 rounded-xl border border-brick/30 bg-brick-soft p-3 text-brick">{error}</p>}

      {phase === "pick" && (
        <label className="group flex cursor-pointer flex-col items-center gap-4 rounded-[1.5rem] border-2 border-dashed border-oyster bg-paper px-6 py-14 text-center transition-colors hover:border-rifle focus-within:border-rifle">
          <span className="grid size-20 place-items-center rounded-full border border-line-strong text-3xl text-cedar">
            <i className="icon-camera" aria-hidden="true" />
          </span>
          <span className="font-display text-2xl font-bold">Take a photo or upload a paper</span>
          <span className="max-w-sm text-cedar/80">A prescription, lab report or PDF. Old handwritten prescriptions work too.</span>
          <span className="btn-primary">Choose file</span>
          <input type="file" accept="image/*,application/pdf" className="hidden" onChange={(e) => onPick(e.target.files?.[0])} />
        </label>
      )}

      {phase === "reading" && (
        <div className="card flex flex-col items-center gap-3 py-14 text-center" role="status">
          <i className="icon-magnifier text-4xl text-data-ink motion-safe:animate-pulse" aria-hidden="true" />
          <p className="font-display text-2xl font-bold">Reading your paper…</p>
          <p className="text-cedar/80">Finding the doctor, date, medicines and tests.</p>
        </div>
      )}

      {(phase === "review" || phase === "saving") && data && (
        <div className="space-y-4">
          {preview && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="Uploaded document" className="max-h-80 w-full rounded-[1.5rem] border border-line bg-paper object-contain" />
          )}
          <div className="flex gap-2 rounded-xl border border-kangaroo bg-sand p-3 text-cedar">
            <i className="icon-eye mt-1" aria-hidden="true" />
            <p>Please check every field. Fields marked <b>check this</b> were hard to read. Correct them before saving.</p>
          </div>

          <div className="card grid gap-3 sm:grid-cols-2">
            <Field label="Type">
              <select className="input" value={data.doc_type} onChange={(e) => set("doc_type", e.target.value as Extraction["doc_type"])}>
                <option value="prescription">Prescription</option>
                <option value="lab_report">Lab report</option>
                <option value="discharge">Discharge summary</option>
                <option value="consultation">Consultation</option>
                <option value="other">Other</option>
              </select>
            </Field>
            <Field label="Date" warn={unsure("doc_date")}>
              <input type="date" className="input" value={data.doc_date ?? ""} onChange={(e) => set("doc_date", e.target.value || null)} />
            </Field>
            <Field label="Doctor" warn={unsure("doctor")}>
              <input className="input" value={data.doctor ?? ""} onChange={(e) => set("doctor", e.target.value || null)} />
            </Field>
            <Field label="Hospital / clinic" warn={unsure("facility")}>
              <input className="input" value={data.facility ?? ""} onChange={(e) => set("facility", e.target.value || null)} />
            </Field>
            <Field label="Reason / complaint" warn={unsure("complaint_or_reason")} wide>
              <input className="input" value={data.complaint_or_reason ?? ""} onChange={(e) => set("complaint_or_reason", e.target.value || null)} />
            </Field>
            <Field label="Diagnosis (as written)" warn={unsure("diagnosis_as_written")} wide>
              <input className="input" value={data.diagnosis_as_written ?? ""} onChange={(e) => set("diagnosis_as_written", e.target.value || null)} />
            </Field>
            <Field label="Summary" wide>
              <textarea className="input" rows={2} value={data.summary} onChange={(e) => set("summary", e.target.value)} />
            </Field>
            <Field label="Follow-up" warn={unsure("follow_up")} wide>
              <input className="input" value={data.follow_up ?? ""} onChange={(e) => set("follow_up", e.target.value || null)} />
            </Field>
          </div>

          <div className="card space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 font-display text-lg font-bold"><i className="icon-pill" aria-hidden="true" />Medicines</h3>
              <button
                className="btn-ghost min-h-10 px-3 text-sm"
                onClick={() => set("medications", [...data.medications, { name: "", dose: null, frequency: null, duration: null, uncertain: false }])}
              >
                <i className="icon-plus" aria-hidden="true" />
                Add
              </button>
            </div>
            {data.medications.length === 0 && <p className="text-sm text-oyster-deep">None found.</p>}
            {data.medications.map((m, i) => (
              <div key={i} className={`grid grid-cols-2 gap-2 rounded-lg p-2 ${m.uncertain ? "bg-sand ring-1 ring-kangaroo" : "bg-merino"} rounded-xl`}>
                <input className="input" placeholder="Name" value={m.name} onChange={(e) => setMed(i, { name: e.target.value, uncertain: false })} />
                <input className="input" placeholder="Dose" value={m.dose ?? ""} onChange={(e) => setMed(i, { dose: e.target.value || null })} />
                <input className="input" placeholder="How often" value={m.frequency ?? ""} onChange={(e) => setMed(i, { frequency: e.target.value || null })} />
                <div className="flex gap-2">
                  <input className="input" placeholder="Duration" value={m.duration ?? ""} onChange={(e) => setMed(i, { duration: e.target.value || null })} />
                  <button className="grid size-12 shrink-0 place-items-center rounded-full text-brick hover:bg-brick-soft" aria-label={`Remove ${m.name || "medicine"}`} onClick={() => set("medications", data.medications.filter((_, j) => j !== i))}><i className="icon-close" aria-hidden="true" /></button>
                </div>
              </div>
            ))}
          </div>

          <div className="card space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 font-display text-lg font-bold"><i className="icon-chemistry text-data-ink" aria-hidden="true" />Test results</h3>
              <button
                className="btn-ghost min-h-10 px-3 text-sm"
                onClick={() => set("lab_results", [...data.lab_results, { test_name: "", value: null, unit: null, ref_range: null }])}
              >
                <i className="icon-plus" aria-hidden="true" />
                Add
              </button>
            </div>
            {data.lab_results.length === 0 && <p className="text-sm text-oyster-deep">None found.</p>}
            {data.lab_results.map((l, i) => (
              <div key={i} className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <input className="input col-span-2" placeholder="Test" value={l.test_name} onChange={(e) => setLab(i, { test_name: e.target.value })} />
                <input
                  className="input"
                  placeholder="Value"
                  inputMode="decimal"
                  value={l.value ?? ""}
                  onChange={(e) => setLab(i, { value: e.target.value === "" ? null : Number(e.target.value) })}
                />
                <input className="input" placeholder="Unit" value={l.unit ?? ""} onChange={(e) => setLab(i, { unit: e.target.value || null })} />
              </div>
            ))}
          </div>

          <button className="btn-primary w-full" disabled={phase === "saving"} onClick={save}>
            {phase === "saving" ? "Saving and anchoring on Avalanche…" : "Confirm and save"}
          </button>
        </div>
      )}

      {phase === "done" && saved && (
        <div className="card flex flex-col items-center gap-3 py-10 text-center" role="status">
          <span className="grid size-16 place-items-center rounded-full bg-moss-soft text-3xl text-moss"><i className="icon-check" aria-hidden="true" /></span>
          <p className="font-display text-xl font-bold">Saved to your timeline</p>
          {saved.explorer ? (
            <p className="text-sm text-cedar/80">
              Integrity anchored on Avalanche.{" "}
              <a href={saved.explorer} target="_blank" rel="noreferrer" className="text-cedar underline">View proof</a>
            </p>
          ) : (
            <p className="text-sm text-cedar">Saved, but anchoring failed ({saved.anchorError}). You can retry from the Privacy page.</p>
          )}
          <div className="flex justify-center gap-2">
            <button className="btn-secondary" onClick={reset}>Scan another</button>
            <Link href="/timeline" className="btn-primary">Open timeline</Link>
          </div>
        </div>
      )}
    </AppShell>
  );
}

function Field({ label, warn, wide, children }: { label: string; warn?: boolean; wide?: boolean; children: React.ReactNode }) {
  return (
    <label className={`block ${wide ? "col-span-2" : ""} ${warn ? "rounded-xl bg-sand p-2 ring-1 ring-kangaroo" : ""}`}>
      <span className="label flex items-center gap-1.5">
        {label}
        {warn && <span className="flex items-center gap-1 text-brick"><i className="icon-warning" aria-hidden="true" />check this</span>}
      </span>
      {children}
    </label>
  );
}
