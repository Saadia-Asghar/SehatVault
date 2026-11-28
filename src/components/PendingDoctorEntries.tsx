"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { docLabel, formatDate } from "@/lib/types";

type Entry = {
  id: string;
  doc_type: string | null;
  doc_date: string | null;
  doctor: string | null;
  facility: string | null;
  summary: string | null;
  medications: { name: string; dose: string | null; frequency: string | null; duration: string | null }[];
};

export default function PendingDoctorEntries({ onAccepted }: { onAccepted?: () => void | Promise<void> }) {
  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    api<{ entries: Entry[] }>("/api/records/pending")
      .then((result) => setEntries(result.entries))
      .catch((e) => setError((e as Error).message));
  }, []);

  async function review(id: string, action: "accept" | "decline") {
    setBusy(id);
    setError("");
    try {
      await api(`/api/records/${id}/review`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action }),
      });
      setEntries((current) => current?.filter((entry) => entry.id !== id) ?? []);
      if (action === "accept") await onAccepted?.();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy("");
    }
  }

  if (entries === null) return error ? <p className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p> : null;
  if (entries.length === 0 && !error) return null;

  return (
    <section className="card mb-4 space-y-3 border border-amber-200">
      <h2 className="font-display text-lg font-bold">Doctor entries waiting for your approval</h2>
      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {entries.map((entry) => (
        <article key={entry.id} className="space-y-2 border-t border-slate-100 pt-3">
          <div className="font-semibold">{docLabel(entry.doc_type)} · {formatDate(entry.doc_date)}</div>
          <div className="text-sm text-slate-600">{[entry.doctor, entry.facility].filter(Boolean).join(" · ")}</div>
          {entry.summary && <p className="whitespace-pre-wrap text-sm">{entry.summary}</p>}
          {entry.medications.length > 0 && (
            <ul className="list-disc pl-5 text-sm">
              {entry.medications.map((medication, index) => (
                <li key={index}>{[medication.name, medication.dose, medication.frequency, medication.duration].filter(Boolean).join(" · ")}</li>
              ))}
            </ul>
          )}
          <div className="flex gap-2">
            <button className="btn-primary" disabled={busy === entry.id} onClick={() => review(entry.id, "accept")}>Accept</button>
            <button className="btn-secondary" disabled={busy === entry.id} onClick={() => review(entry.id, "decline")}>Decline</button>
          </div>
        </article>
      ))}
    </section>
  );
}
