"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { docLabel, formatDate } from "@/lib/types";
import { api, supabase } from "@/lib/client";
import { Wordmark } from "@/components/ui";
import DoctorEntryBadge from "@/components/DoctorEntryBadge";

type MedicationDraft = { name: string; dose: string; frequency: string; duration: string };
type EntryDraft = {
  doc_type: "consultation" | "prescription";
  doc_date: string;
  diagnosis: string;
  notes: string;
  medications: MedicationDraft[];
};

type Rec = {
  id: string;
  doc_type: string | null;
  doc_date: string | null;
  doctor: string | null;
  facility: string | null;
  doctor_verified: boolean;
  summary: string | null;
  file_url: string | null;
  explorer: string | null;
  anchored: boolean;
  medications: { name: string; dose: string | null; frequency: string | null; duration: string | null }[];
  lab_results: { test_name: string; value: number | null; unit: string | null }[];
};
type View =
  | { state: "active"; patient: string; brief: string | null; expires_at: string; records: Rec[]; contract: string | null }
  | { state: "invalid" | "expired" | "revoked" | "error" | "rate_limited" | "unavailable" };

const MESSAGES: Record<string, string> = {
  invalid: "This link is not valid.",
  expired: "This access has expired.",
  revoked: "The patient has revoked this access.",
  error: "Could not load records. Please try again.",
  rate_limited: "Too many requests. Please wait a minute and refresh.",
  unavailable: "Could not confirm this permission on Avalanche right now. Please refresh in a moment.",
};

const RETRYABLE = new Set(["error", "rate_limited", "unavailable"]);

function timeLeft(expiresAt: string, now: number): string {
  const ms = new Date(expiresAt).getTime() - now;
  if (ms <= 0) return "expired";
  const mins = Math.floor(ms / 60_000);
  const h = Math.floor(mins / 60);
  const d = Math.floor(h / 24);
  if (d >= 1) return `${d}d ${h % 24}h left`;
  if (h >= 1) return `${h}h ${mins % 60}m left`;
  return `${Math.max(1, mins)}m left`;
}

function useNow(intervalMs: number): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return now;
}

export default function DoctorView() {
  const { token } = useParams<{ token: string }>();
  const [view, setView] = useState<View | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [started, setStarted] = useState(false);
  const [viewerName, setViewerName] = useState("");
  const [submittedName, setSubmittedName] = useState("");
  const [signedIn, setSignedIn] = useState(false);
  const [doctorVerified, setDoctorVerified] = useState(false);
  const [entryOpen, setEntryOpen] = useState(false);
  const [entryBusy, setEntryBusy] = useState(false);
  const [entryError, setEntryError] = useState("");
  const [entrySent, setEntrySent] = useState(false);
  const [entry, setEntry] = useState<EntryDraft>({
    doc_type: "consultation",
    doc_date: new Date().toISOString().slice(0, 10),
    diagnosis: "",
    notes: "",
    medications: [],
  });
  const now = useNow(30_000);

  useEffect(() => {
    const auth = supabase().auth;
    const { data: { subscription } } = auth.onAuthStateChange((_event, session) => setSignedIn(!!session));
    auth.getSession().then(({ data }) => setSignedIn(!!data.session)).catch(() => setSignedIn(false));
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!signedIn) {
      setDoctorVerified(false);
      return;
    }
    let active = true;
    api<{ status: "pending" | "verified" | "rejected" | null; chain_verified: boolean }>("/api/doctor/me")
      .then(({ status, chain_verified }) => {
        if (active) setDoctorVerified(status === "verified" && chain_verified);
      })
      .catch(() => {
        if (active) setDoctorVerified(false);
      });
    return () => {
      active = false;
    };
  }, [signedIn]);

  useEffect(() => {
    if (!started) return;
    const controller = new AbortController();
    fetch(`/api/s/${token}`, {
      cache: "no-store",
      headers: { "x-viewer-name": submittedName },
      signal: controller.signal,
    })
      .then((r) => r.json())
      .then((d) => setView(d.state ? d : { state: "error" }))
      .catch((e) => {
        if (e.name !== "AbortError") setView({ state: "error" });
      });
    return () => controller.abort();
  }, [token, attempt, started, submittedName]);

  const retry = () => {
    setView(null);
    setAttempt((n) => n + 1);
  };

  async function submitEntry(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setEntryBusy(true);
    setEntryError("");
    try {
      await api(`/api/s/${token}/entries`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(entry),
      });
      setEntrySent(true);
      setEntryOpen(false);
    } catch (e) {
      setEntryError((e as Error).message);
    } finally {
      setEntryBusy(false);
    }
  }

  if (!started) {
    return (
      <div className="mx-auto grid min-h-dvh max-w-md place-items-center px-6">
        <form
          className="card w-full space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            setSubmittedName(viewerName);
            setStarted(true);
          }}
        >
          <div>
            <Wordmark />
            <h1 className="display mt-6 text-[2rem]">Shared medical papers</h1>
            <p className="mt-2 text-cedar/80">A patient shared these papers with you. You can add your name before opening them.</p>
          </div>
          <label className="block space-y-1 text-sm font-bold">
            Your name / clinic (optional)
            <input
              className="input mt-1 w-full"
              type="text"
              maxLength={80}
              value={viewerName}
              onChange={(event) => setViewerName(event.target.value)}
              autoComplete="organization"
            />
          </label>
          <button className="btn-primary w-full" type="submit">Open shared papers<i className="icon-arrow-right" aria-hidden="true" /></button>
        </form>
      </div>
    );
  }

  if (!view) return <div className="grid min-h-dvh place-items-center text-oyster-deep" role="status">Loading shared papers…</div>;

  if (view.state !== "active") {
    return (
      <div className="mx-auto grid min-h-dvh max-w-md place-items-center px-6 text-center">
        <div className="card flex flex-col items-center gap-3 py-10">
          <span className="grid size-16 place-items-center rounded-full border border-line-strong text-3xl"><i className="icon-lock" aria-hidden="true" /></span>
          <p className="font-display text-2xl font-bold">{MESSAGES[view.state]}</p>
          {RETRYABLE.has(view.state) ? (
            <button className="btn-secondary" onClick={retry}>Try again</button>
          ) : (
            <p className="text-cedar/80">Ask the patient to share a new QR code from SehatVault.</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 py-6 sm:px-6">
      <header className="space-y-6">
        <div className="flex items-center justify-between gap-3 border-b border-line pb-4">
          <Wordmark />
          <span className="chip-data" title={new Date(view.expires_at).toLocaleString()}>
            <i className="icon-clock" aria-hidden="true" />
            {timeLeft(view.expires_at, now)}
          </span>
        </div>
        <div>
          <p className="text-oyster-deep">Shared by the patient</p>
          <h1 className="display text-[clamp(2.2rem,6vw,3.4rem)]">{view.patient}</h1>
          <p className="mt-2 text-cedar/80">{view.records.length} {view.records.length === 1 ? "paper" : "papers"} shared for this visit. Read only.</p>
        </div>
      </header>

      {view.brief && (
        <section className="panel-data">
          <h2 className="mb-3 flex items-center gap-2 font-display text-xl font-bold"><i className="icon-notebook text-data-ink" aria-hidden="true" />Consultation brief</h2>
          <p dir="auto" className="whitespace-pre-wrap leading-relaxed">{view.brief}</p>
          <p className="mt-3 text-sm text-data-ink">Prepared by AI from the patient&apos;s own records. Check against the original documents below.</p>
        </section>
      )}

      <section className="space-y-3">
        <h2 className="group-label">Shared papers</h2>
        {view.records.map((r) => (
          <article key={r.id} className="card space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-oyster-deep">{docLabel(r.doc_type)}</p>
                <h3 className="font-display text-xl font-bold">{formatDate(r.doc_date)}</h3>
                <p className="text-cedar/80">{[r.doctor, r.facility].filter(Boolean).join(" · ")}</p>
                {r.doctor_verified && <div className="mt-1"><DoctorEntryBadge explorer={r.explorer} /></div>}
              </div>
              {r.anchored && <span className="badge shrink-0"><i className="icon-shield-check" aria-hidden="true" />Integrity anchored</span>}
            </div>
            {r.summary && <p dir="auto">{r.summary}</p>}
            {r.medications.length > 0 && (
              <ul className="list-disc space-y-0.5 pl-5">
                {r.medications.map((m, i) => (
                  <li key={i}>{[m.name, m.dose, m.frequency, m.duration].filter(Boolean).join(" · ")}</li>
                ))}
              </ul>
            )}
            {r.lab_results.length > 0 && (
              <ul className="flex flex-wrap gap-1.5">
                {r.lab_results.map((l, i) => (
                  <li key={i} className="chip-data num">{l.test_name}: {l.value ?? "?"} {l.unit ?? ""}</li>
                ))}
              </ul>
            )}
            {r.file_url && <a href={r.file_url} target="_blank" rel="noopener noreferrer" className="btn-secondary min-h-10 px-4 text-sm"><i className="icon-doc" aria-hidden="true" />Open original paper</a>}
          </article>
        ))}
      </section>

      {doctorVerified && new Date(view.expires_at).getTime() > now && (
        <section className="card space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-xl font-bold">Doctor entry</h2>
            <button className="btn-secondary" disabled={entrySent} onClick={() => setEntryOpen((open) => !open)}>
              {entrySent ? "Sent for approval" : "Add note / prescription"}
            </button>
          </div>
          {entrySent && <p className="text-sm text-cedar">Sent to the patient for approval. It will appear in their timeline only after they accept it.</p>}
          {entryError && <p role="alert" className="rounded-xl border border-brick/30 bg-brick-soft p-3 text-brick">{entryError}</p>}
          {entryOpen && !entrySent && (
            <form className="space-y-3" onSubmit={submitEntry}>
              <label className="block space-y-1 text-sm font-bold">
                Entry type
                <select
                  className="input"
                  value={entry.doc_type}
                  onChange={(event) => setEntry({ ...entry, doc_type: event.target.value as EntryDraft["doc_type"] })}
                >
                  <option value="consultation">Consultation</option>
                  <option value="prescription">Prescription</option>
                </select>
              </label>
              <label className="block space-y-1 text-sm font-bold">
                Date
                <input className="input" type="date" required value={entry.doc_date} onChange={(event) => setEntry({ ...entry, doc_date: event.target.value })} />
              </label>
              <label className="block space-y-1 text-sm font-bold">
                Diagnosis
                <textarea className="input" required maxLength={2000} rows={2} value={entry.diagnosis} onChange={(event) => setEntry({ ...entry, diagnosis: event.target.value })} />
              </label>
              <label className="block space-y-1 text-sm font-bold">
                Notes
                <textarea className="input" maxLength={8000} rows={4} value={entry.notes} onChange={(event) => setEntry({ ...entry, notes: event.target.value })} />
              </label>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold">Medications</h3>
                  <button
                    className="btn-ghost min-h-10 px-3 text-sm"
                    type="button"
                    onClick={() => setEntry({ ...entry, medications: [...entry.medications, { name: "", dose: "", frequency: "", duration: "" }] })}
                  >
                    Add medication
                  </button>
                </div>
                {entry.medications.map((medication, index) => (
                  <div key={index} className="grid grid-cols-2 gap-2">
                    <input className="input" required placeholder="Name" value={medication.name} onChange={(event) => {
                      const medications = [...entry.medications];
                      medications[index] = { ...medication, name: event.target.value };
                      setEntry({ ...entry, medications });
                    }} />
                    <input className="input" placeholder="Dose" value={medication.dose} onChange={(event) => {
                      const medications = [...entry.medications];
                      medications[index] = { ...medication, dose: event.target.value };
                      setEntry({ ...entry, medications });
                    }} />
                    <input className="input" placeholder="Frequency" value={medication.frequency} onChange={(event) => {
                      const medications = [...entry.medications];
                      medications[index] = { ...medication, frequency: event.target.value };
                      setEntry({ ...entry, medications });
                    }} />
                    <div className="flex gap-2">
                      <input className="input" placeholder="Duration" value={medication.duration} onChange={(event) => {
                        const medications = [...entry.medications];
                        medications[index] = { ...medication, duration: event.target.value };
                        setEntry({ ...entry, medications });
                      }} />
                      <button className="btn-danger shrink-0" type="button" onClick={() => setEntry({
                        ...entry,
                        medications: entry.medications.filter((_, medicationIndex) => medicationIndex !== index),
                      })}>Remove</button>
                    </div>
                  </div>
                ))}
              </div>
              <button className="btn-primary w-full" disabled={entryBusy}>
                {entryBusy ? "Sending for patient approval…" : "Send entry to patient"}
              </button>
            </form>
          )}
        </section>
      )}

      <footer className="space-y-1 border-t border-line pb-8 pt-4 text-sm text-oyster-deep">
        <p>Not medical advice. Information comes from documents uploaded by the patient.</p>
        <p>
          This visit was recorded as an access event on Avalanche.{" "}
          {view.contract && <a className="underline" href={view.contract} target="_blank" rel="noreferrer">Contract on Avalanche</a>}
        </p>
      </footer>
    </div>
  );
}
