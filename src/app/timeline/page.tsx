"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import AppShell from "@/components/AppShell";
import RecordCard from "@/components/RecordCard";
import PendingDoctorEntries from "@/components/PendingDoctorEntries";
import { api } from "@/lib/client";
import { DOC_LABELS, type RecordRow } from "@/lib/types";

export default function TimelinePage() {
  const [records, setRecords] = useState<RecordRow[] | null>(null);
  const [type, setType] = useState("");
  const [source, setSource] = useState("");
  const [q, setQ] = useState("");
  const [error, setError] = useState("");

  const loadRecords = useCallback(() => {
    setError("");
    api<{ records: RecordRow[] }>("/api/records")
      .then((d) => setRecords(d.records))
      .catch((e) => setError(e.message));
  }, []);
  useEffect(loadRecords, [loadRecords]);

  const groups = useMemo(() => {
    const needle = q.toLowerCase();
    const list = (records ?? []).filter(
      (r) =>
        (!type || r.doc_type === type) &&
        (!source || (source === "doctor_entries" ? r.doctor_verified : !r.doctor_verified)) &&
        (!needle || JSON.stringify(r).toLowerCase().includes(needle)),
    );
    const byYear = new Map<string, RecordRow[]>();
    for (const r of list) {
      const y = r.doc_date?.slice(0, 4) ?? "Undated";
      byYear.set(y, [...(byYear.get(y) ?? []), r]);
    }
    return [...byYear.entries()];
  }, [records, type, source, q]);

  async function openFile(id: string) {
    try {
      const { url } = await api<{ url: string }>(`/api/records/${id}`);
      window.open(url, "_blank");
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <AppShell title="Health timeline">
      <PendingDoctorEntries onAccepted={loadRecords} />
      <div className="mb-4 grid gap-2 sm:grid-cols-3">
        <input className="input" placeholder="Search doctor, medicine, test…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="input" value={type} onChange={(e) => setType(e.target.value)}>
          <option value="">All types</option>
          {Object.entries(DOC_LABELS).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
        <select className="input" aria-label="Source" value={source} onChange={(e) => setSource(e.target.value)}>
          <option value="">All sources</option>
          <option value="my_uploads">My uploads</option>
          <option value="doctor_entries">Doctor entries</option>
        </select>
      </div>
      {error && <p className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {records === null && !error && <p className="text-slate-500">Loading…</p>}
      {records && groups.length === 0 && <p className="text-slate-500">No records match.</p>}
      <div className="space-y-6">
        {groups.map(([year, list]) => (
          <section key={year}>
            <h2 className="mb-2 font-display text-lg font-bold text-brand">{year}</h2>
            <div className="grid gap-3 border-l-2 border-teal-200 pl-4 lg:grid-cols-2">
              {list.map((r) => (
                <RecordCard
                  key={r.id}
                  r={r}
                  action={<button className="text-sm text-brand underline" onClick={() => openFile(r.id)}>Open original</button>}
                />
              ))}
            </div>
          </section>
        ))}
      </div>
    </AppShell>
  );
}
