"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import RecordCard from "@/components/RecordCard";
import PendingDoctorEntries from "@/components/PendingDoctorEntries";
import { api } from "@/lib/client";
import { formatDate, type RecordRow } from "@/lib/types";
import { currentMedicines, labTrends } from "@/lib/health";
import { Icon, MiniBars, Stat } from "@/components/ui";

type Share = { id: string; state: string };

export default function Dashboard() {
  const [records, setRecords] = useState<RecordRow[] | null>(null);
  const [shares, setShares] = useState<Share[]>([]);
  const [error, setError] = useState("");

  const loadRecords = useCallback(() => {
    setError("");
    api<{ records: RecordRow[] }>("/api/records")
      .then((d) => setRecords(d.records))
      .catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    loadRecords();
    api<{ shares: Share[] }>("/api/share")
      .then((d) => setShares(d.shares))
      .catch(() => {});
  }, [loadRecords]);

  const active = shares.filter((s) => s.state === "active").length;

  const trends = records ? labTrends(records) : [];
  const medicines = records ? currentMedicines(records) : null;
  const verified = records?.filter((r) => r.tx_hash).length;

  return (
    <AppShell>
      <h1 className="display text-[clamp(1.9rem,8.4vw,2.6rem)]">Assalam-o-Alaikum</h1>
      <p className="mt-1 text-lg text-cedar/80">Your medical history, organised and under your control.</p>

      <div className="mt-5 flex flex-wrap gap-3">
        <Link href="/upload" className="btn-primary">
          <Icon name="camera" />
          Scan a paper
        </Link>
        <Link href="/agent" className="btn-secondary">
          <Icon name="bubble" />
          Ask Sehat AI
        </Link>
      </div>

      <div className="mt-6">
        <PendingDoctorEntries onAccepted={loadRecords} />
      </div>

      {error && (
        <p role="alert" className="mt-4 flex gap-2 rounded-xl border border-brick/30 bg-brick-soft p-3 text-sm text-brick">
          <Icon name="warning" className="mt-0.5" />
          {error}
          <button type="button" className="ml-auto font-bold underline" onClick={loadRecords}>Try again</button>
        </p>
      )}

      <section aria-labelledby="your-health" className="mt-8">
        <h2 id="your-health" className="group-label mb-3">Your health</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {trends.map((t) => (
            <Stat key={t.test} icon="graph" label={t.test} value={t.latest.value} unit={t.unit} className="col-span-1">
              {t.points.length > 1 && (
                <MiniBars unit={t.unit} bars={t.points.map((p) => ({ label: p.date.slice(0, 4), value: p.value }))} />
              )}
              <span className="text-sm text-oyster-deep">{formatDate(t.latest.date)}</span>
            </Stat>
          ))}
          <Stat icon="pill" label="Medicines now" value={medicines?.names.length ?? "–"} className="col-span-2 sm:col-span-1">
            {medicines ? (
              <>
                <ul className="flex flex-wrap gap-1.5">
                  {medicines.names.map((name) => <li key={name} className="chip">{name}</li>)}
                </ul>
                <span className="mt-auto text-sm text-oyster-deep">From your prescription of {formatDate(medicines.date)}</span>
              </>
            ) : (
              <p className="text-sm leading-snug text-oyster-deep">No prescription yet</p>
            )}
          </Stat>
          <Stat icon="docs" label="Papers" value={records?.length ?? "–"}>
            <p className="text-sm text-oyster-deep">{verified ?? "–"} verified on Avalanche</p>
          </Stat>
          <Stat icon="share" label="Active shares" value={active} className="sm:col-span-2">
            <Link href="/share" className="text-sm font-bold underline">Manage shares</Link>
          </Stat>

        </div>
        {records !== null && trends.length === 0 && records.length > 0 && (
          <p className="mt-3 text-sm text-oyster-deep">Lab results you scan will show their trend here.</p>
        )}
      </section>

      <section aria-labelledby="recent" className="mt-10">
        <div className="mb-3 flex items-center justify-between">
          <h2 id="recent" className="group-label">Recent papers</h2>
          <Link href="/timeline" className="btn-ghost min-h-10 px-3 text-sm">
            See all
            <Icon name="arrow-right" />
          </Link>
        </div>
        <div className="grid gap-3 lg:grid-cols-2">
          {records === null && !error && <p className="text-oyster-deep" role="status">Loading your papers…</p>}
          {records?.length === 0 && (
            <div className="card col-span-full flex flex-col items-start gap-3">
              <p className="font-display text-xl font-bold">No papers yet</p>
              <p className="text-cedar/80">Take a photo of a prescription or lab report to start your history.</p>
              <Link href="/upload" className="btn-primary">
                <Icon name="camera" />
                Scan your first paper
              </Link>
            </div>
          )}
          {records?.slice(0, 4).map((r) => <RecordCard key={r.id} r={r} />)}
        </div>
      </section>
    </AppShell>
  );
}
