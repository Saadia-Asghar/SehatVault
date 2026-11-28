"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import RecordCard from "@/components/RecordCard";
import PendingDoctorEntries from "@/components/PendingDoctorEntries";
import { api } from "@/lib/client";
import type { RecordRow } from "@/lib/types";
import Icon, { type IconName } from "@/components/Icon";

type Share = { id: string; state: "active" | "expired" | "revoked"; record_count: number; views: number; expires_at: string; created_at: string };
type ChainStatus = {
  configured: boolean;
  contract: string | null;
  contractUrl: string | null;
  relayer: string | null;
  relayerBalance: string | null;
  funded: boolean;
  deployed: boolean;
};

export default function Dashboard() {
  const [records, setRecords] = useState<RecordRow[] | null>(null);
  const [shares, setShares] = useState<Share[]>([]);
  const [chain, setChain] = useState<ChainStatus | null>(null);
  const [error, setError] = useState("");
  const [seeding, setSeeding] = useState(false);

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
    fetch("/api/status")
      .then((r) => r.json())
      .then(setChain)
      .catch(() => {});
  }, [loadRecords]);

  async function loadSamples() {
    setSeeding(true);
    setError("");
    try {
      await api("/api/sample-records", { method: "POST" });
      loadRecords();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSeeding(false);
    }
  }

  const active = shares.filter((s) => s.state === "active");
  const views = shares.reduce((n, s) => n + (s.views ?? 0), 0);
  const verified = records?.filter((r) => r.tx_hash).length ?? 0;
  const empty = records?.length === 0;

  return (
    <AppShell>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold lg:text-3xl">Assalam-o-Alaikum</h1>
          <p className="text-slate-600">Your medical history, organised, verified and under your control.</p>
        </div>
        <Link href="/upload" className="btn-primary hidden sm:inline-block">+ Add a document</Link>
      </div>

      <PendingDoctorEntries onAccepted={loadRecords} />
      {chain && !chain.configured && <ChainSetupBanner chain={chain} />}
      {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon="folder" label="Records" value={records?.length ?? "–"} />
        <Stat icon="chain" label="Verified on Avalanche" value={records ? verified : "–"} />
        <Stat icon="link" label="Active shares" value={active.length} />
        <Stat icon="doctor" label="Doctor views" value={views} />
      </div>

      <div className="mb-8 grid gap-3 sm:grid-cols-3">
        <Action href="/upload" icon="camera" title="Scan a document" text="Photo or PDF, even old handwritten prescriptions." />
        <Action href="/agent" icon="sparkles" title="Prepare a visit" text="Sehat AI builds a cited brief for your next doctor." />
        <Action href="/timeline" icon="calendar" title="See your timeline" text="Every visit, medicine and test, year by year." />
      </div>

      {empty ? (
        <GetStarted onSamples={loadSamples} seeding={seeding} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <section className="lg:col-span-2">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">Recent records</h2>
              <Link href="/timeline" className="text-sm text-brand">See all</Link>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {records === null && !error && <p className="text-slate-500">Loading…</p>}
              {records?.slice(0, 4).map((r) => <RecordCard key={r.id} r={r} />)}
            </div>
          </section>

          <aside className="space-y-4">
            <div className="card space-y-2">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold">Shared with doctors</h2>
                <Link href="/share" className="text-sm text-brand">Manage</Link>
              </div>
              {shares.length === 0 ? (
                <p className="text-sm text-slate-600">
                  Nothing shared yet. Ask <Link href="/agent" className="text-brand underline">Sehat AI</Link> to prepare a visit and create a QR.
                </p>
              ) : (
                <ul className="space-y-2 text-sm">
                  {shares.slice(0, 4).map((s) => (
                    <li key={s.id} className="flex items-center justify-between gap-2">
                      <span>{s.record_count} records · {s.views} view{s.views === 1 ? "" : "s"}</span>
                      <span
                        className={`badge ${s.state === "active" ? "bg-teal-50 text-brand" : s.state === "revoked" ? "bg-red-50 text-red-700" : "bg-slate-100 text-slate-600"}`}
                      >
                        {s.state}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="card space-y-2 text-sm">
              <h2 className="font-display font-bold">Your vault on Avalanche</h2>
              <p className="text-slate-600">
                Each document gets a tamper-proof fingerprint and every share is a time-limited permission on the Fuji testnet. No
                medical data goes on-chain.
              </p>
              <ChainLine chain={chain} />
              <Link href="/privacy" className="text-brand underline">Verify a document →</Link>
            </div>
          </aside>
        </div>
      )}
    </AppShell>
  );
}

function Stat({ icon, label, value }: { icon: IconName; label: string; value: number | string }) {
  return (
    <div className="card">
      <Icon name={icon} className="h-5 w-5 text-brand" />
      <div className="font-display text-2xl font-extrabold text-brand">{value}</div>
      <div className="text-xs text-slate-600">{label}</div>
    </div>
  );
}

function Action({ href, icon, title, text }: { href: string; icon: IconName; title: string; text: string }) {
  return (
    <Link href={href} className="card group flex gap-3 transition hover:border-brand hover:shadow-md">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-teal-50 text-brand"><Icon name={icon} /></span>
      <span>
        <span className="block font-semibold text-brand-ink group-hover:text-brand">{title}</span>
        <span className="text-sm text-slate-600">{text}</span>
      </span>
    </Link>
  );
}

const STEPS = [
  { n: 1, title: "Add your papers", text: "Scan prescriptions and reports. AI reads them, you confirm, and each one is fingerprinted on Avalanche." },
  { n: 2, title: "Ask Sehat AI", text: "Tell it about your next visit. It gathers the right records and writes a brief with sources." },
  { n: 3, title: "Share with one QR", text: "You approve, the doctor scans, no app needed. Every view is logged and you can revoke anytime." },
];

function GetStarted({ onSamples, seeding }: { onSamples: () => void; seeding: boolean }) {
  return (
    <section className="card space-y-5">
      <div>
        <h2 className="font-display text-xl font-bold">Get started in 3 steps</h2>
        <p className="text-sm text-slate-600">Your vault is empty. Add your first document, or load sample records to explore every feature.</p>
      </div>
      <ol className="grid gap-3 md:grid-cols-3">
        {STEPS.map((s) => (
          <li key={s.n} className="rounded-xl bg-teal-50 p-4">
            <span className="mb-2 grid h-8 w-8 place-items-center rounded-full bg-brand font-bold text-white">{s.n}</span>
            <p className="font-semibold">{s.title}</p>
            <p className="text-sm text-slate-600">{s.text}</p>
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap gap-3">
        <Link href="/upload" className="btn-primary">Scan your first document</Link>
        <button className="btn-secondary" onClick={onSamples} disabled={seeding}>
          {seeding ? "Loading 14 sample records…" : "Load sample records"}
        </button>
      </div>
      <p className="text-xs text-slate-500">Sample records are fictional (2022–2026) and clearly marked. Not medical advice.</p>
    </section>
  );
}

function ChainLine({ chain }: { chain: ChainStatus | null }) {
  if (!chain) return <p className="text-slate-500">Checking network…</p>;
  return (
    <ul className="space-y-1">
      <li>Network: <b>Avalanche Fuji C-Chain</b></li>
      <li>
        Contract:{" "}
        {chain.deployed && chain.contractUrl ? (
          <a href={chain.contractUrl} target="_blank" rel="noreferrer" className="text-brand underline">
            {chain.contract?.slice(0, 10)}… ↗
          </a>
        ) : (
          <span className="text-amber-700">not deployed yet</span>
        )}
      </li>
      <li>Status: {chain.configured ? <span className="text-emerald-700">● live</span> : <span className="text-amber-700">● setup pending</span>}</li>
    </ul>
  );
}

function ChainSetupBanner({ chain }: { chain: ChainStatus }) {
  const reason = !chain.relayer
    ? "the sponsor wallet is not configured"
    : !chain.funded
      ? `the sponsor wallet needs test AVAX (balance ${chain.relayerBalance ?? "0"})`
      : "the SehatVault contract is not deployed yet";
  return (
    <div role="status" className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
      <b>Avalanche setup pending:</b> {reason}. You can browse and organise records; saving proofs and QR sharing start working once
      it is ready.
    </div>
  );
}
