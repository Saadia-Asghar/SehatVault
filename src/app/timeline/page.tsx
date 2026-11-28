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
      <div className="mb-8 grid gap-2 sm:grid-cols-3">
        <input className="input" type="search" aria-label="Search your papers" placeholder="Search doctor, medicine, test…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="input" aria-label="Type of paper" value={type} onChange={(e) => setType(e.target.value)}>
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
      {error && <p role="alert" className="mb-4 rounded-xl border border-brick/30 bg-brick-soft p-3 text-brick">{error}</p>}
      {records === null && !error && <p className="text-oyster-deep" role="status">Loading your papers…</p>}
      {records && groups.length === 0 && <p className="card-quiet text-cedar/80">No papers match. Try another word or clear the filters.</p>}
      <div className="space-y-10">
        {groups.map(([year, list]) => (
          <section key={year}>
            <h2 className="display num mb-3 flex items-center gap-3 text-[2rem]">
              {year}
              <span className="h-px flex-1 bg-line" aria-hidden="true" />
              <span className="font-sans text-sm font-bold normal-case tracking-normal text-oyster-deep">{list.length} {list.length === 1 ? "paper" : "papers"}</span>
            </h2>
            <div className="grid gap-3 lg:grid-cols-2">
              {list.map((r) => (
                <RecordCard
                  key={r.id}
                  r={r}
                  action={<button className="btn-secondary min-h-10 px-4 text-sm" onClick={() => openFile(r.id)}><i className="icon-doc" aria-hidden="true" />Open original</button>}
                />
              ))}
            </div>
          </section>
        ))}
      </div>
    </AppShell>
  );
}
