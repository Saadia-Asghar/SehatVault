"use client";
import { useCallback, useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { api } from "@/lib/client";

type Doctor = {
  user_id: string;
  full_name: string;
  license_number: string;
  specialty: string;
  facility: string;
  created_at: string;
};

export default function AdminDoctorsPage() {
  return (
    <AppShell title="Doctor applications">
      <PendingDoctors />
    </AppShell>
  );
}

function PendingDoctors() {
  const [doctors, setDoctors] = useState<Doctor[] | null>(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [forbidden, setForbidden] = useState(false);

  const load = useCallback(() => {
    api<{ doctors: Doctor[] }>("/api/admin/doctors")
      .then((result) => {
        setDoctors(result.doctors);
        setForbidden(false);
      })
      .catch((e) => {
        if ((e as Error).message === "Admin access required") setForbidden(true);
        else setError((e as Error).message);
      });
  }, []);
  useEffect(load, [load]);

  async function decide(userId: string, action: "verify" | "reject") {
    setBusy(userId);
    setError("");
    try {
      await api(`/api/admin/doctors/${encodeURIComponent(userId)}/${action}`, { method: "POST" });
      load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy("");
    }
  }

  return (
    <div className="space-y-3">
      {forbidden && <div className="card text-center text-cedar/80">Admin access required.</div>}
      {error && <p className="rounded-xl border border-brick/30 bg-brick-soft p-3 text-brick">{error}</p>}
      {!forbidden && doctors === null && !error && <p className="text-oyster-deep">Loading applications…</p>}
      {!forbidden && doctors?.length === 0 && <div className="card text-center text-cedar/80">No pending applications.</div>}
      {doctors?.map((doctor) => (
        <div key={doctor.user_id} className="card space-y-2">
          <div className="font-bold">{doctor.full_name}</div>
          <div className="text-sm text-cedar/80">
            {doctor.license_number} · {doctor.specialty} · {doctor.facility}
          </div>
          <div className="text-xs text-oyster-deep">Submitted {new Date(doctor.created_at).toLocaleString()}</div>
          <div className="flex gap-2">
            <button className="btn-primary" disabled={busy === doctor.user_id} onClick={() => decide(doctor.user_id, "verify")}>
              {busy === doctor.user_id ? "Working…" : "Verify"}
            </button>
            <button className="btn-secondary" disabled={busy === doctor.user_id} onClick={() => decide(doctor.user_id, "reject")}>
              Reject
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
