"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { docLabel, formatDate } from "@/lib/types";
import { api, supabase } from "@/lib/client";
import DoctorEntryBadge from "@/components/DoctorEntryBadge";
import Icon from "@/components/Icon";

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
            <span className="font-display text-xl font-extrabold">Sehat<span className="text-brand">Vault</span></span>
            <p className="mt-2 text-sm text-slate-600">Optionally identify yourself before opening these shared records.</p>
          </div>
          <label className="block space-y-1 text-sm font-medium">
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
          <button className="btn-primary w-full" type="submit">Open shared records</button>
        </form>
      </div>
    );
  }

  if (!view) return <div className="grid min-h-dvh place-items-center text-slate-500">Loading shared records…</div>;

  if (view.state !== "active") {
    return (
      <div className="mx-auto grid min-h-dvh max-w-md place-items-center px-6 text-center">
        <div className="card space-y-2">
          <div className="flex justify-center"><Icon name="lock" className="h-12 w-12 text-brand" /></div>
          <p className="font-display text-xl font-bold">{MESSAGES[view.state]}</p>
          {RETRYABLE.has(view.state) ? (
            <button className="btn-secondary" onClick={retry}>Try again</button>
          ) : (
            <p className="text-sm text-slate-600">Ask the patient to share a new QR code from SehatVault.</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4 px-4 py-6">
      <header className="space-y-1">
        <span className="font-display text-xl font-extrabold">Sehat<span className="text-brand">Vault</span></span>
        <p className="text-sm text-slate-600">
          Shared by <b>{view.patient}</b> · shared access ·{" "}
          <span className="font-semibold text-brand" title={new Date(view.expires_at).toLocaleString()}>
            {timeLeft(view.expires_at, now)}
          </span>
        </p>
      </header>

      {view.brief && (
        <section className="card">
          <h2 className="mb-2 font-display text-lg font-bold">Consultation brief</h2>
          <p className="whitespace-pre-wrap text-sm">{view.brief}</p>
          <p className="mt-2 text-xs text-slate-500">Prepared by AI from the patient&apos;s own records. Check against the original documents below.</p>
        </section>
      )}

      <section className="space-y-3">
        <h2 className="font-display text-lg font-bold">Shared records ({view.records.length})</h2>
        {view.records.map((r) => (
          <div key={r.id} className="card space-y-2">
            <div className="flex items-start justify-between">
              <div>
                <div className="text-xs font-semibold uppercase text-brand">{docLabel(r.doc_type)}</div>
                <div className="font-semibold">{formatDate(r.doc_date)}</div>
                <div className="text-sm text-slate-600">{[r.doctor, r.facility].filter(Boolean).join(" · ")}</div>
                {r.doctor_verified && <DoctorEntryBadge explorer={r.explorer} />}
              </div>
              {r.anchored && <span className="badge bg-teal-50 text-brand">✓ Integrity anchored</span>}
            </div>
            {r.summary && <p className="text-sm">{r.summary}</p>}
            {r.medications.length > 0 && (
              <ul className="list-disc pl-5 text-sm">
                {r.medications.map((m, i) => (
                  <li key={i}>{[m.name, m.dose, m.frequency, m.duration].filter(Boolean).join(" · ")}</li>
                ))}
              </ul>
            )}
            {r.lab_results.length > 0 && (
              <ul className="list-disc pl-5 text-sm">
                {r.lab_results.map((l, i) => (
                  <li key={i}>{l.test_name}: {l.value ?? "?"} {l.unit ?? ""}</li>
                ))}
              </ul>
            )}
            {r.file_url && <a href={r.file_url} target="_blank" rel="noopener noreferrer" className="text-sm text-brand underline">Open original document ↗</a>}
          </div>
        ))}
      </section>

      {doctorVerified && new Date(view.expires_at).getTime() > now && (
        <section className="card space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-lg font-bold">Doctor entry</h2>
            <button className="btn-secondary" disabled={entrySent} onClick={() => setEntryOpen((open) => !open)}>
              {entrySent ? "Sent for approval" : "Add note / prescription"}
            </button>
          </div>
          {entrySent && <p className="text-sm text-brand">Sent to the patient for approval. It will appear in their timeline only after they accept it.</p>}
          {entryError && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{entryError}</p>}
          {entryOpen && !entrySent && (
            <form className="space-y-3" onSubmit={submitEntry}>
              <label className="block space-y-1 text-sm font-medium">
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
              <label className="block space-y-1 text-sm font-medium">
                Date
                <input className="input" type="date" required value={entry.doc_date} onChange={(event) => setEntry({ ...entry, doc_date: event.target.value })} />
              </label>
              <label className="block space-y-1 text-sm font-medium">
                Diagnosis
                <textarea className="input" required maxLength={2000} rows={2} value={entry.diagnosis} onChange={(event) => setEntry({ ...entry, diagnosis: event.target.value })} />
              </label>
              <label className="block space-y-1 text-sm font-medium">
                Notes
                <textarea className="input" maxLength={8000} rows={4} value={entry.notes} onChange={(event) => setEntry({ ...entry, notes: event.target.value })} />
              </label>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold">Medications</h3>
                  <button
                    className="text-sm text-brand underline"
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
                      <button className="text-red-600" type="button" onClick={() => setEntry({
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

      <footer className="space-y-1 pb-8 text-xs text-slate-500">
        <p>Not medical advice. Information comes from documents uploaded by the patient.</p>
        <p>
          This visit was recorded as an access event on Avalanche.{" "}
          {view.contract && <a className="underline" href={view.contract} target="_blank" rel="noreferrer">Contract ↗</a>}
        </p>
      </footer>
    </div>
  );
}
