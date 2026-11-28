"use client";
import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { api } from "@/lib/client";

type DoctorStatus = "pending" | "verified" | "rejected" | null;
type Registration = {
  full_name: string;
  license_number: string;
  specialty: string;
  facility: string;
};

const INITIAL: Registration = { full_name: "", license_number: "", specialty: "", facility: "" };

export default function DoctorRegistrationPage() {
  return (
    <AppShell title="Doctor registration">
      <DoctorRegistrationForm />
    </AppShell>
  );
}

function DoctorRegistrationForm() {
  const [status, setStatus] = useState<DoctorStatus>(null);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(INITIAL);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api<{ status: DoctorStatus }>("/api/doctor/me")
      .then((result) => setStatus(result.status))
      .catch((e) => setError((e as Error).message))
      .finally(() => setLoading(false));
  }, []);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await api<{ status: "pending" }>("/api/doctor/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(form),
      });
      setStatus(result.status);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-cedar/80">Submit your professional details for review. Verification is required before you can add records as a doctor.</p>
      {error && <p className="rounded-xl border border-brick/30 bg-brick-soft p-3 text-brick">{error}</p>}
      {loading ? (
        <p className="text-oyster-deep">Loading registration status…</p>
      ) : status === "pending" ? (
        <div className="card">Your registration is pending review.</div>
      ) : status === "verified" ? (
        <div className="card">Your doctor account is verified.</div>
      ) : status === "rejected" ? (
        <div className="card">Your registration was not approved.</div>
      ) : (
        <form className="card space-y-3" onSubmit={submit}>
          <label className="block space-y-1 text-sm font-bold">
            Full name
            <input className="input" required maxLength={120} value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
          </label>
          <label className="block space-y-1 text-sm font-bold">
            PMDC / licence number
            <input className="input" required maxLength={80} value={form.license_number} onChange={(e) => setForm({ ...form, license_number: e.target.value })} />
          </label>
          <label className="block space-y-1 text-sm font-bold">
            Specialty
            <input className="input" required maxLength={120} value={form.specialty} onChange={(e) => setForm({ ...form, specialty: e.target.value })} />
          </label>
          <label className="block space-y-1 text-sm font-bold">
            Facility
            <input className="input" required maxLength={160} value={form.facility} onChange={(e) => setForm({ ...form, facility: e.target.value })} />
          </label>
          <button className="btn-primary w-full" disabled={busy}>
            {busy ? "Submitting…" : "Submit for verification"}
          </button>
        </form>
      )}
    </div>
  );
}
