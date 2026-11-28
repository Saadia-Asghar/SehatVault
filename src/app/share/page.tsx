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
  active: "bg-teal-50 text-brand",
  expired: "bg-slate-100 text-slate-600",
  revoked: "bg-red-50 text-red-700",
};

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
      <p className="mb-4 text-sm text-slate-600">
        Every share is a time-limited permission registered on Avalanche. New shares are created by{" "}
        <Link href="/agent" className="text-brand underline">Sehat AI</Link>.
      </p>
      {error && <p className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {shares === null && !error && <p className="text-slate-500">Loading…</p>}
      {shares?.length === 0 && <div className="card text-center text-slate-600">No shares yet.</div>}
      <div className="space-y-3">
        {shares?.map((s) => (
          <div key={s.id} className="card space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold">{s.record_count} records</span>
              <span className={`badge ${STATE_STYLE[s.state]}`}>{s.state}</span>
            </div>
            <div className="text-sm text-slate-600">
              Created {new Date(s.created_at).toLocaleString()} · expires {new Date(s.expires_at).toLocaleString()}
            </div>
            <div className="text-sm text-slate-600">Total views: {s.views}</div>
            <div className="flex flex-wrap gap-3 text-sm">
              {s.explorer && <a className="text-brand underline" href={s.explorer} target="_blank" rel="noreferrer">Permission tx ↗</a>}
              {s.revoke_explorer && <a className="text-brand underline" href={s.revoke_explorer} target="_blank" rel="noreferrer">Revocation tx ↗</a>}
            </div>
            <details onToggle={(event) => void loadHistory(s.id, event.currentTarget.open)}>
              <summary className="cursor-pointer text-sm font-semibold text-brand">Access history</summary>
              <div className="mt-2 space-y-2 text-sm">
                {historyLoading[s.id] && <p className="text-slate-500">Loading access history…</p>}
                {historyErrors[s.id] && <p className="text-red-700">{historyErrors[s.id]}</p>}
                {histories[s.id]?.length === 0 && <p className="text-slate-500">No access events.</p>}
                {histories[s.id]?.map((log, index) => (
                  <div key={`${log.accessed_at}-${index}`} className="border-t border-slate-100 pt-2">
                    <p>{new Date(log.accessed_at).toLocaleString()} · {log.viewer_name || "Anonymous doctor"} · {log.result ?? "unknown"}</p>
                    {log.tx_hash && (
                      <a
                        className="text-brand underline"
                        href={`https://testnet.snowtrace.io/tx/${encodeURIComponent(log.tx_hash)}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        View proof ↗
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
              <button className="btn-secondary px-3 py-1 text-sm" disabled={busy === s.id} onClick={() => revoke(s.id)}>
                {busy === s.id ? "Checking Avalanche…" : "Record revocation on Avalanche"}
              </button>
            )}
          </div>
        ))}
      </div>
    </AppShell>
  );
}
