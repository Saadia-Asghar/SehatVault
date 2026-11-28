"use client";
import { useEffect, useRef, useState } from "react";
import AppShell from "@/components/AppShell";
import { api } from "@/lib/client";
import { docLabel, formatDate } from "@/lib/types";
import type { AgentResult, Approval, ChatTurn, CitationSource, Step } from "@/lib/agent";
import { useWallet } from "@/components/WalletGate";

const STEP_LABELS: Record<string, string> = {
  search_records: "Searching your medical history",
  get_record: "Reading a record",
  list_medications: "Listing recorded medicines",
  compare_lab_results: "Comparing lab results",
  generate_visit_brief: "Writing consultation brief",
  request_approval: "Waiting for your approval",
  verify_document: "Verifying document integrity",
};

const SUGGESTIONS = [
  "I'm seeing a cardiologist tomorrow. Prepare my history and share it for 24 hours.",
  "When was my last blood test?",
  "Which medicines have I been prescribed?",
  "Compare my HbA1c results.",
];

type Msg = { role: "user" | "model"; text: string; steps?: Step[]; sources?: CitationSource[]; approval?: Approval };
type ShareResult = { url: string; qr: string; expires_at: string; explorer: string | null };

export default function AgentPage() {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Newer browsers return a Promise from scrollIntoView; an effect must not return it.
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs, busy]);

  async function send(text: string) {
    if (!text.trim() || busy) return;
    const history: ChatTurn[] = msgs.map((m) => ({ role: m.role, text: m.text }));
    setMsgs((m) => [...m, { role: "user", text }]);
    setInput("");
    setBusy(true);
    setError("");
    try {
      const res = await api<AgentResult>("/api/agent", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ message: text, history }),
      });
      setMsgs((m) => [...m, { role: "model", text: res.answer, steps: res.steps, sources: res.sources, approval: res.approval }]);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppShell title="Sehat AI">
      <p className="mb-6 flex max-w-xl gap-2 text-cedar/80">
        <i className="icon-shield mt-1" aria-hidden="true" />
        Answers come only from your uploaded papers, each with its source. Sehat AI does not diagnose or prescribe.
      </p>

      {msgs.length === 0 && (
        <div className="mb-4 space-y-2">
          {SUGGESTIONS.map((s) => (
            <button key={s} onClick={() => send(s)} className="flex min-h-14 w-full items-center justify-between gap-3 rounded-[var(--radius-card)] border border-line bg-paper px-4 py-3 text-left transition-colors hover:border-rifle">
              <span>{s}</span>
              <i className="icon-arrow-right shrink-0 text-oyster-deep" aria-hidden="true" />
            </button>
          ))}
        </div>
      )}

      <div className="space-y-4">
        {msgs.map((m, i) =>
          m.role === "user" ? (
            <div key={i} className="ml-auto max-w-[85%] rounded-[1.25rem] rounded-br-md bg-rifle px-4 py-2.5 text-merino" dir="auto">{m.text}</div>
          ) : (
            <div key={i} className="space-y-3">
              {m.steps && m.steps.length > 0 && <AgentTrace steps={m.steps} />}
              {m.text && <div dir="auto" className="card whitespace-pre-wrap leading-relaxed"><CitedText text={m.text} sources={m.sources ?? []} /></div>}
              {m.approval && <ApprovalCard approval={m.approval} />}
            </div>
          ),
        )}
        {busy && <div className="card flex items-center gap-2 text-cedar/80" role="status"><i className="icon-magnifier text-oyster-deep motion-safe:animate-pulse" aria-hidden="true" />Sehat AI is reading your papers…</div>}
        {error && <p role="alert" className="rounded-xl border border-brick/30 bg-brick-soft p-3 text-brick">{error}</p>}
        <div ref={endRef} />
      </div>

      <form
        className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-10 mx-auto flex max-w-5xl gap-2 border-t border-line bg-merino px-4 py-3 sm:px-6 lg:bottom-0 lg:left-64 lg:px-10 lg:py-4"
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
      >
        <input className="input rounded-full" dir="auto" aria-label="Ask Sehat AI about your papers" placeholder="Ask about your papers…" value={input} onChange={(e) => setInput(e.target.value)} />
        <button className="btn-primary shrink-0 px-5" disabled={busy}><i className="icon-paper-plane" aria-hidden="true" />Send</button>
      </form>
      <div className="h-16" />
    </AppShell>
  );
}

/** A consultation brief: "- " lines become a real list, other lines are section headings. */
function BriefText({ text, sources }: { text: string; sources: CitationSource[] }) {
  const blocks: { heading: string | null; items: string[] }[] = [];
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    const bullet = line.match(/^[-*•]\s+(.*)$/);
    if (bullet) {
      if (blocks.length === 0) blocks.push({ heading: null, items: [] });
      blocks[blocks.length - 1].items.push(bullet[1]);
    } else {
      blocks.push({ heading: line, items: [] });
    }
  }
  return (
    <div dir="auto" className="mt-3 space-y-3 leading-relaxed">
      {blocks.map((b, i) => (
        <div key={i}>
          {b.heading && <p className="font-bold"><CitedText text={b.heading} sources={sources} /></p>}
          {b.items.length > 0 && (
            <ul className="mt-1 list-disc space-y-1 pl-5 marker:text-oyster">
              {b.items.map((item, j) => <li key={j}><CitedText text={item} sources={sources} /></li>)}
            </ul>
          )}
        </div>
      ))}
    </div>
  );
}

function CitedText({ text, sources }: { text: string; sources: CitationSource[] }) {
  const sourceById = new Map(sources.map((source) => [source.id.toLowerCase(), source]));
  const citationPattern = /\[rec:([0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})\]/gi;
  const nodes: React.ReactNode[] = [];
  let cursor = 0;
  for (const match of text.matchAll(citationPattern)) {
    const index = match.index ?? 0;
    nodes.push(text.slice(cursor, index));
    const source = sourceById.get(match[1].toLowerCase());
    nodes.push(source ? <CitationChip key={`${source.id}-${index}`} source={source} /> : match[0]);
    cursor = index + match[0].length;
  }
  nodes.push(text.slice(cursor));
  return <>{nodes}</>;
}

function CitationChip({ source }: { source: CitationSource }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function openFile() {
    const tab = window.open("about:blank", "_blank");
    if (!tab) {
      setError("Allow pop-ups to open the source record.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const { url } = await api<{ url: string }>(`/api/records/${source.id}/file`);
      tab.opener = null;
      tab.location.replace(url);
    } catch {
      tab.close();
      setError("Could not open this source record. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <span className="mx-1 inline-flex flex-col align-middle">
      <button
        type="button"
        className="chip-data max-w-full cursor-pointer whitespace-normal py-0.5 text-left text-xs transition-colors hover:bg-data-mist disabled:opacity-50"
        onClick={openFile}
        disabled={busy}
        title="Open the original record"
      >
        <i className="icon-doc" aria-hidden="true" />
        {busy ? "Opening…" : `${formatDate(source.date)} · ${source.doctor ?? "Doctor not recorded"} · ${docLabel(source.type)}`}
      </button>
      {error && <span className="mt-1 text-xs text-brick">{error}</span>}
    </span>
  );
}

function AgentTrace({ steps }: { steps: Step[] }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (shown >= steps.length) return;
    const t = setTimeout(() => setShown((n) => n + 1), 450);
    return () => clearTimeout(t);
  }, [shown, steps.length]);
  return (
    <div className="card-quiet space-y-2 py-4 text-sm">
      <p className="group-label">What Sehat AI did</p>
      {steps.slice(0, shown).map((s, i) => (
        <div key={i} className="flex items-center gap-2">
          <i className={s.ok ? "icon-check text-moss" : "icon-close text-brick"} role="img" aria-label={s.ok ? "Done" : "Failed"} />
          <span className="font-bold">{STEP_LABELS[s.name] ?? s.name}</span>
          {s.summary !== (STEP_LABELS[s.name] ?? s.name) && <span className="text-oyster-deep">· {s.summary}</span>}
        </div>
      ))}
      {shown < steps.length && <div className="text-oyster-deep motion-safe:animate-pulse">Working…</div>}
    </div>
  );
}

function ApprovalCard({ approval }: { approval: Approval }) {
  const wallet = useWallet();
  const [selected, setSelected] = useState<string[]>(approval.record_ids);
  const [hours, setHours] = useState(approval.duration_hours);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<ShareResult | null>(null);

  async function approve() {
    setBusy(true);
    setError("");
    try {
      const res = await api<ShareResult>("/api/share", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ record_ids: selected, duration_hours: hours, brief: approval.brief }),
      });
      setResult(res);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (result) {
    return (
      <div className="card space-y-4 border-data-mist text-center">
        <p className="display text-[1.8rem]">Show this to your doctor</p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={result.qr} alt="QR code for your shared papers" className="mx-auto w-60 rounded-xl border border-line bg-white p-2" />
        <p className="text-sm text-cedar/80">
          Expires {new Date(result.expires_at).toLocaleString()}. Revoke anytime from the Share tab.
        </p>
        <div className="flex flex-wrap justify-center gap-2 text-sm">
          <button className="btn-secondary" onClick={() => navigator.clipboard.writeText(result.url)}><i className="icon-link" aria-hidden="true" />Copy link</button>
          {result.explorer && (
            <a className="btn-secondary" href={result.explorer} target="_blank" rel="noreferrer">Permission on Avalanche</a>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="card space-y-4 border-rifle">
      <p className="flex items-center gap-2 font-display text-xl font-bold"><i className="icon-lock" aria-hidden="true" />Approve sharing</p>
      {approval.brief && (
        <details open className="group border-y border-line py-4">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 font-bold [&::-webkit-details-marker]:hidden">
            Consultation brief
            <i className="icon-chevron-down text-oyster-deep transition-transform duration-200 group-open:rotate-180" aria-hidden="true" />
          </summary>
          <BriefText text={approval.brief} sources={approval.records} />
        </details>
      )}
      <div className="space-y-1">
        {approval.records.map((r) => (
          <label key={r.id} className="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl px-2 py-2 hover:bg-merino">
            <input
              type="checkbox"
              className="mt-1 size-5 accent-rifle"
              checked={selected.includes(r.id)}
              onChange={(e) => setSelected((s) => (e.target.checked ? [...s, r.id] : s.filter((x) => x !== r.id)))}
            />
            <span>
              <b>{docLabel(r.type)}</b> · {formatDate(r.date)} {r.doctor ? `· ${r.doctor}` : ""}
              {r.summary && <span className="block text-oyster-deep">{r.summary}</span>}
            </span>
          </label>
        ))}
      </div>
      <div className="flex gap-2">
        {[1, 24, 168].map((h) => (
          <button
            key={h}
            onClick={() => setHours(h)}
            aria-pressed={hours === h}
            className={`min-h-11 flex-1 rounded-full border px-3 text-sm font-bold transition-colors ${hours === h ? "border-rifle bg-rifle text-merino" : "border-oyster-deep text-cedar hover:bg-cedar/5"}`}
          >
            {h === 1 ? "1 hour" : h === 24 ? "24 hours" : "7 days"}
          </button>
        ))}
      </div>
      <p className="text-sm text-oyster-deep">Anyone with the QR link can view these records until it expires or you revoke it.</p>
      {error && <p role="alert" className="rounded-xl border border-brick/30 bg-brick-soft p-3 text-brick">{error}</p>}
      <button className="btn-primary w-full" disabled={busy || selected.length === 0 || !wallet.ready} onClick={approve}>
        {!wallet.ready ? "Connect MetaMask on Fuji to create a QR" : busy ? "Registering permission on Avalanche…" : `Approve & create QR on Avalanche (${selected.length} records)`}
      </button>
    </div>
  );
}
