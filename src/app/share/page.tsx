"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import { api } from "@/lib/client";

type Share = {
  id: string;
  expires_at: string;
  created_at: string;
  state: "active" | "expired" | "revoked";
  record_count: number;
  views: number;
  explorer: string | null;
  revoke_explorer: string | null;
};

type AccessLog = {
  accessed_at: string;
  result: string | null;
  tx_hash: string | null;
  viewer_name: string | null;
};

const STATE_STYLE = {
  active: { cls: "chip-data", icon: "clock", label: "Active" },
  expired: { cls: "chip text-oyster-deep", icon: "hourglass", label: "Expired" },
  revoked: { cls: "chip border-brick/40 bg-brick-soft text-brick", icon: "ban", label: "Revoked" },
};

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true });

export default function SharePage() {
  const [shares, setShares] = useState<Share[] | null>(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [histories, setHistories] = useState<Record<string, AccessLog[]>>({});
  const [historyLoading, setHistoryLoading] = useState<Record<string, boolean>>({});
  const [historyErrors, setHistoryErrors] = useState<Record<string, string>>({});

  const load = useCallback(() => {
    api<{ shares: Share[] }>("/api/share")
      .then((d) => setShares(d.shares))
      .catch((e) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  async function loadHistory(id: string, open: boolean) {
    if (!open || histories[id] || historyLoading[id]) return;
    setHistoryLoading((current) => ({ ...current, [id]: true }));
    setHistoryErrors((current) => ({ ...current, [id]: "" }));
    try {
      const result = await api<{ logs: AccessLog[] }>(`/api/share/${id}/logs`);
      setHistories((current) => ({ ...current, [id]: result.logs }));
    } catch (e) {
      setHistoryErrors((current) => ({ ...current, [id]: (e as Error).message }));
    } finally {
      setHistoryLoading((current) => ({ ...current, [id]: false }));
    }
  }

  async function revoke(id: string) {
    const alreadyRevoked = shares?.find((s) => s.id === id)?.state === "revoked";
    if (!alreadyRevoked && !confirm("Revoke this access? The doctor will no longer be able to open the link.")) return;
    setBusy(id);
    setError("");
    try {
      const res = await api<{ chainPending?: boolean }>(`/api/share/${id}/revoke`, { method: "POST" });
      if (res.chainPending) {
        setError("Access is revoked and the link no longer opens. Recording it on Avalanche failed. Press Revoke again later to retry.");
      }
      load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy("");
    }
  }

  return (
    <AppShell title="Shared access">
      <p className="mb-6 max-w-xl text-cedar/80">
        Every share is a time-limited permission registered on Avalanche. New shares are created by{" "}
        <Link href="/agent" className="font-bold underline">Sehat AI</Link>.
      </p>
      {error && <p role="alert" className="mb-4 rounded-xl border border-brick/30 bg-brick-soft p-3 text-brick">{error}</p>}
      {shares === null && !error && <p className="text-oyster-deep" role="status">Loading your shares…</p>}
      {shares?.length === 0 && (
        <div className="card flex flex-col items-start gap-3">
          <p className="font-display text-xl font-bold">No shares yet</p>
          <p className="text-cedar/80">Ask Sehat AI to prepare your history for a doctor. You approve it before anything is shared.</p>
          <Link href="/agent" className="btn-primary"><i className="icon-bubble" aria-hidden="true" />Open Sehat AI</Link>
        </div>
      )}
      <div className="space-y-3">
        {shares?.map((s) => (
          <article key={s.id} className={`card space-y-3 ${s.state === "active" ? "border-data-mist" : ""}`}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-bold">{s.record_count} {s.record_count === 1 ? "paper" : "papers"} shared</h2>
                <p className="mt-0.5 text-cedar/80">
                  Created {when(s.created_at)} · {s.state === "active" ? "closes" : "closed"} {when(s.expires_at)}
                </p>
              </div>
              <span className={`${STATE_STYLE[s.state].cls} shrink-0`}>
                <i className={`icon-${STATE_STYLE[s.state].icon}`} aria-hidden="true" />
                {STATE_STYLE[s.state].label}
              </span>
            </div>
            <p className="flex items-center gap-2 text-cedar/80"><i className="icon-eye" aria-hidden="true" /><span className="num">{s.views} {s.views === 1 ? "view" : "views"}</span></p>
            <div className="flex flex-wrap gap-4 text-sm">
              {s.explorer && <a className="font-bold underline" href={s.explorer} target="_blank" rel="noreferrer">Permission on Avalanche</a>}
              {s.revoke_explorer && <a className="font-bold underline" href={s.revoke_explorer} target="_blank" rel="noreferrer">Revocation on Avalanche</a>}
            </div>
            <details onToggle={(event) => void loadHistory(s.id, event.currentTarget.open)}>
              <summary className="flex min-h-11 cursor-pointer items-center gap-2 font-bold"><i className="icon-notebook" aria-hidden="true" />Access history</summary>
              <div className="mt-2 space-y-2 text-sm">
                {historyLoading[s.id] && <p className="text-oyster-deep">Loading access history…</p>}
                {historyErrors[s.id] && <p className="text-brick">{historyErrors[s.id]}</p>}
                {histories[s.id]?.length === 0 && <p className="text-oyster-deep">No access events.</p>}
                {histories[s.id]?.map((log, index) => (
                  <div key={`${log.accessed_at}-${index}`} className="border-t border-line pt-2">
                    <p>{when(log.accessed_at)} · {log.viewer_name || "Anonymous doctor"} · {log.result ?? "unknown"}</p>
                    {log.tx_hash && (
                      <a
                        className="text-cedar underline"
                        href={`https://testnet.snowtrace.io/tx/${encodeURIComponent(log.tx_hash)}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        View proof
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </details>
            {s.state === "active" && (
              <button className="btn-danger" disabled={busy === s.id} onClick={() => revoke(s.id)}>
                {busy === s.id ? "Revoking on Avalanche…" : "Revoke access"}
              </button>
            )}
            {s.state === "revoked" && !s.revoke_explorer && (
              <button className="btn-secondary min-h-10 px-4 text-sm" disabled={busy === s.id} onClick={() => revoke(s.id)}>
                {busy === s.id ? "Checking Avalanche…" : "Record revocation on Avalanche"}
              </button>
            )}
          </article>
        ))}
      </div>
    </AppShell>
  );
}
