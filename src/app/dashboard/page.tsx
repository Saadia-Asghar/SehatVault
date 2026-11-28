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

const STATE_CHIP: Record<Share["state"], string> = {
  active: "chip-data",
  expired: "chip text-oyster-deep",
  revoked: "chip border-brick/40 bg-brick-soft text-brick",
};

const DASH_TABS = ["Overview", "Health", "Sharing & proof"] as const;

export default function Dashboard() {
  const [records, setRecords] = useState<RecordRow[] | null>(null);
  const [shares, setShares] = useState<Share[]>([]);
  const [chain, setChain] = useState<ChainStatus | null>(null);
  const [error, setError] = useState("");
  const [seeding, setSeeding] = useState(false);
  const [tab, setTab] = useState<(typeof DASH_TABS)[number]>("Overview");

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

  const active = shares.filter((s) => s.state === "active").length;
  const views = shares.reduce((n, s) => n + (s.views ?? 0), 0);
  const trends = records ? labTrends(records) : [];
  const medicines = records ? currentMedicines(records) : null;
  const verified = records?.filter((r) => r.tx_hash).length;
  const empty = records?.length === 0;

  return (
    <AppShell>
      <h1 className="display text-[clamp(1.9rem,8.4vw,2.6rem)]">Assalam-o-Alaikum</h1>
      <p className="mt-1 text-lg text-cedar/80">Your medical history, under your control.</p>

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

      <div className="mt-6 space-y-4">
        <PendingDoctorEntries onAccepted={loadRecords} />
        {chain && !chain.configured && <ChainSetupBanner chain={chain} />}
        {error && (
          <p role="alert" className="flex gap-2 rounded-xl border border-brick/30 bg-brick-soft p-3 text-sm text-brick">
            <Icon name="warning" className="mt-0.5" />
            {error}
            <button type="button" className="ml-auto font-bold underline" onClick={loadRecords}>Try again</button>
          </p>
        )}
      </div>

      {empty ? (
        <GetStarted onSamples={loadSamples} seeding={seeding} />
      ) : (
        <>
          <div role="tablist" aria-label="Dashboard sections" className="mt-8 flex gap-1 border-b border-line">
            {DASH_TABS.map((t) => (
              <button
                key={t}
                role="tab"
                aria-selected={tab === t}
                onClick={() => setTab(t)}
                className={`-mb-px border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
                  tab === t ? "border-cedar text-cedar" : "border-transparent text-oyster-deep hover:text-cedar"
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          {tab === "Overview" && (
            <div className="mt-6 space-y-8">
              <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-4">
                {[
                  ["Papers", records?.length ?? "–"],
                  ["Verified on Avalanche", verified ?? "–"],
                  ["Active shares", active],
                  ["Doctor views", views],
                ].map(([label, value]) => (
                  <div key={label as string} className="bg-paper p-4">
                    <dt className="text-xs text-oyster-deep">{label}</dt>
                    <dd className="num mt-1 font-display text-2xl font-bold">{value}</dd>
                  </div>
                ))}
              </dl>
              <section aria-labelledby="recent">
                <div className="mb-3 flex items-center justify-between">
                  <h2 id="recent" className="group-label">Recent papers</h2>
                  <Link href="/timeline" className="btn-ghost min-h-10 px-3 text-sm">
                    See all
                    <Icon name="arrow-right" />
                  </Link>
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  {records === null && !error && <p className="text-oyster-deep" role="status">Loading your papers…</p>}
                  {records?.slice(0, 4).map((r) => <RecordCard key={r.id} r={r} />)}
                </div>
              </section>
            </div>
          )}

          {tab === "Health" && (
            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {trends.map((t) => (
                <Stat key={t.test} icon="graph" label={t.test} value={t.latest.value} unit={t.unit}>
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
                    <span className="mt-auto text-sm text-oyster-deep">From {formatDate(medicines.date)}</span>
                  </>
                ) : (
                  <p className="text-sm text-oyster-deep">No prescription yet</p>
                )}
              </Stat>
            </div>
          )}

          {tab === "Sharing & proof" && (
            <div className="mt-6 grid gap-8 lg:grid-cols-2">
              <section aria-labelledby="shared">
                <div className="flex items-center justify-between">
                  <h2 id="shared" className="font-display text-lg font-bold">Shared with doctors</h2>
                  <Link href="/share" className="text-sm font-bold underline">Manage</Link>
                </div>
                {shares.length === 0 ? (
                  <p className="mt-2 text-sm text-oyster-deep">Nothing shared yet. Ask Sehat AI to prepare a visit.</p>
                ) : (
                  <ul className="mt-3 divide-y divide-line text-sm">
                    {shares.slice(0, 6).map((s) => (
                      <li key={s.id} className="flex items-center justify-between gap-2 py-2">
                        <span className="num">{s.record_count} papers · {s.views} {s.views === 1 ? "view" : "views"}</span>
                        <span className={`${STATE_CHIP[s.state]} min-h-7 px-2.5 text-xs capitalize`}>{s.state}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
              <section aria-labelledby="vault" className="text-sm">
                <h2 id="vault" className="font-display text-lg font-bold">Your vault on Avalanche</h2>
                <p className="mt-1 text-oyster-deep">Fingerprints and share times only. No medical data on-chain.</p>
                <ChainLine chain={chain} />
                <Link href="/privacy" className="mt-2 inline-flex items-center gap-1 font-bold underline">
                  <Icon name="shield-check" />
                  Verify a paper
                </Link>
              </section>
            </div>
          )}
        </>
      )}
    </AppShell>
  );
}

const STEPS = [
  { icon: "camera", title: "Add your papers", text: "Scan, check, saved." },
  { icon: "bubble", title: "Ask Sehat AI", text: "A brief with sources." },
  { icon: "qr-code", title: "Share one QR", text: "You approve. It closes." },
];

function GetStarted({ onSamples, seeding }: { onSamples: () => void; seeding: boolean }) {
  return (
    <section aria-labelledby="get-started" className="mt-8">
      <h2 id="get-started" className="display text-[2rem]">Get started</h2>
      <p className="mt-1 text-cedar/80">Your vault is empty. Add a paper, or load samples to explore.</p>
      <ol className="mt-6 grid gap-6 sm:grid-cols-3">
        {STEPS.map((s) => (
          <li key={s.title} className="border-t border-cedar/70 pt-4">
            <Icon name={s.icon} className="text-2xl text-oyster-deep" />
            <p className="mt-3 font-display text-xl font-bold">{s.title}</p>
            <p className="text-oyster-deep">{s.text}</p>
          </li>
        ))}
      </ol>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/upload" className="btn-primary">
          <Icon name="camera" />
          Scan your first paper
        </Link>
        <button className="btn-secondary" onClick={onSamples} disabled={seeding}>
          {seeding ? "Loading 14 sample papers…" : "Load sample papers"}
        </button>
      </div>
      <p className="mt-3 text-sm text-oyster-deep">Samples are fictional (2022–2026) and clearly marked. Not medical advice.</p>
    </section>
  );
}

function ChainLine({ chain }: { chain: ChainStatus | null }) {
  if (!chain) return <p className="mt-2 text-oyster-deep">Checking network…</p>;
  return (
    <ul className="mt-3 space-y-1">
      <li>Network: <b>Avalanche Fuji</b></li>
      <li>
        Contract:{" "}
        {chain.deployed && chain.contractUrl ? (
          <a href={chain.contractUrl} target="_blank" rel="noreferrer" className="font-bold underline">
            {chain.contract?.slice(0, 10)}…
          </a>
        ) : (
          <span className="text-brick">not deployed yet</span>
        )}
      </li>
      <li className="flex items-center gap-1.5">
        Status:
        <span className={`size-2 rounded-full ${chain.configured ? "bg-moss" : "bg-kangaroo"}`} aria-hidden="true" />
        <b>{chain.configured ? "live" : "setup pending"}</b>
      </li>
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
    <div role="status" className="flex gap-2 rounded-xl border border-kangaroo bg-sand p-3 text-sm">
      <Icon name="info" className="mt-0.5" />
      <p><b>Avalanche setup pending:</b> {reason}. Browsing works; proofs and QR sharing start once it is ready.</p>
    </div>
  );
}
