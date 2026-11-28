"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Logo } from "@/components/AppShell";
import { api, supabase } from "@/lib/client";
import { docLabel, formatDate, type RecordRow } from "@/lib/types";

type VerifyResult = { intact: boolean; anchoredOnChain: boolean | null; checked: string };

export default function PrivacyPage() {
  const [records, setRecords] = useState<RecordRow[]>([]);
  const [contract, setContract] = useState<string | null>(null);
  const [results, setResults] = useState<Record<string, VerifyResult | string>>({});
  const [fileRecord, setFileRecord] = useState("");
  const [fileResult, setFileResult] = useState<VerifyResult | string | null>(null);
  const [signedIn, setSignedIn] = useState(false);
  const [loadError, setLoadError] = useState("");

  const load = useCallback(
    async () => {
      const d = await api<{ records: RecordRow[]; contract: string | null }>("/api/records");
      setLoadError("");
        setRecords(d.records);
        setContract(d.contract);
    },
    [],
  );
  useEffect(() => {
    let active = true;
    supabase().auth.getSession()
      .then(({ data }) => {
        if (!active || !data.session) return;
        setSignedIn(true);
        load().catch((e) => {
          if (active) setLoadError((e as Error).message);
        });
      })
      .catch((e: unknown) => {
        if (active) setLoadError((e as Error).message);
      });
    return () => {
      active = false;
    };
  }, [load]);

  async function verify(id: string) {
    setResults((r) => ({ ...r, [id]: "Checking…" }));
    try {
      const res = await api<VerifyResult>("/api/verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ record_id: id }),
      });
      setResults((r) => ({ ...r, [id]: res }));
    } catch (e) {
      setResults((r) => ({ ...r, [id]: (e as Error).message }));
    }
  }

  async function retry(id: string) {
    setResults((r) => ({ ...r, [id]: "Anchoring…" }));
    try {
      const res = await api<{ alreadyAnchored?: boolean }>(`/api/records/${id}`, { method: "POST" });
      await load();
      setResults((r) => ({ ...r, [id]: res.alreadyAnchored ? "Already on Avalanche" : "Anchored on Avalanche" }));
    } catch (e) {
      setResults((r) => ({ ...r, [id]: (e as Error).message }));
    }
  }

  async function verifyFile(file: File | undefined) {
    if (!file || !fileRecord) return;
    setFileResult("Checking…");
    const fd = new FormData();
    fd.append("record_id", fileRecord);
    fd.append("file", file);
    try {
      setFileResult(await api<VerifyResult>("/api/verify", { method: "POST", body: fd }));
    } catch (e) {
      setFileResult((e as Error).message);
    }
  }

  return (
    <div className="mx-auto min-h-dvh max-w-3xl">
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-merino px-4 py-3">
        <Link href="/" aria-label="SehatVault home"><Logo /></Link>
        <Link href={signedIn ? "/dashboard" : "/login"} className="btn-ghost px-3 text-sm">
          {signedIn ? "Back to app" : "Sign in"}
        </Link>
      </header>
      <main className="px-4 py-8">
        <h1 className="display mb-6 text-[clamp(2.4rem,6vw,3.6rem)]">Privacy &amp; proof</h1>
        {loadError && <p role="alert" className="mb-4 rounded-xl border border-brick/30 bg-brick-soft p-3 text-brick">{loadError}</p>}

        <div className="panel-data mb-6 space-y-3">
          <p className="flex items-center gap-2 font-display text-xl font-bold"><i className="icon-shield text-oyster-deep" aria-hidden="true" />What is stored on Avalanche?</p>
          <ul className="list-disc space-y-1 pl-5 text-cedar/80">
            <li>A salted fingerprint (hash) of each document, which proves it was not changed.</li>
            <li>Share permissions: random id, expiry time, revoked or not.</li>
            <li>Access events: a timestamp each time a shared link is opened.</li>
          </ul>
          <p className="text-cedar/80">
            <b>Never on-chain:</b> your name, documents, medicines, diagnoses or links. Files stay in private storage.
          </p>
          {contract && <a href={contract} target="_blank" rel="noreferrer" className="text-cedar underline">View the SehatVault contract on Fuji</a>}
        </div>

        {signedIn ? (
          <>
            <div className="card mb-6 space-y-3">
              <p className="font-display text-xl font-bold">Check a copy of a paper</p>
              <p className="text-sm text-cedar/80">Upload a file someone gave you to see if it matches your registered original.</p>
              <select className="input" value={fileRecord} onChange={(e) => setFileRecord(e.target.value)}>
                <option value="">Select the original record…</option>
                {records.map((r) => (
                  <option key={r.id} value={r.id}>{docLabel(r.doc_type)} · {formatDate(r.doc_date)} {r.doctor ? `· ${r.doctor}` : ""}</option>
                ))}
              </select>
              <input type="file" disabled={!fileRecord} onChange={(e) => verifyFile(e.target.files?.[0])} className="text-sm file:mr-3 file:rounded-full file:border file:border-oyster-deep file:bg-transparent file:px-4 file:py-2 file:font-bold file:text-cedar" />
              {fileResult && <Result r={fileResult} />}
            </div>

            <div className="space-y-2">
              {records.map((r) => (
                <div key={r.id} className="card flex flex-wrap items-center justify-between gap-2 text-sm">
                  <div>
                    <div className="font-bold">{docLabel(r.doc_type)} · {formatDate(r.doc_date)}</div>
                    {r.explorer ? (
                      <a href={r.explorer} target="_blank" rel="noreferrer" className="text-cedar underline">Registration on Avalanche</a>
                    ) : (
                      <button onClick={() => retry(r.id)} className="text-cedar underline">Not anchored. Retry</button>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {results[r.id] && <Result r={results[r.id]} />}
                    <button className="btn-secondary min-h-10 px-4 text-sm" onClick={() => verify(r.id)}><i className="icon-shield-check" aria-hidden="true" />Verify</button>
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="card text-sm text-cedar/80">
            Sign in to check your own documents and their proof.
            {" "}<Link href="/login" className="font-bold text-cedar underline">Sign in</Link>
          </div>
        )}
      </main>
    </div>
  );
}

function Result({ r }: { r: VerifyResult | string }) {
  if (typeof r === "string") return <span className="text-cedar/80">{r}</span>;
  return r.intact ? (
    <span className="chip-data">
      <i className="icon-check" aria-hidden="true" />Intact{r.anchoredOnChain ? " · matches Avalanche" : r.anchoredOnChain === false ? " · not on-chain" : ""}
    </span>
  ) : (
    <span className="chip border-brick/40 bg-brick-soft text-brick"><i className="icon-warning" aria-hidden="true" />Modified: does not match the registered version</span>
  );
}
