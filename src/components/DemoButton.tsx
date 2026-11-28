"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { startDemo } from "@/lib/client";

type Props = { className: string; label?: string };

export default function DemoButton({ className, label = "Try the demo" }: Props) {
  const router = useRouter();
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/demo/status")
      .then((response) => response.ok ? response.json() : null)
      .then((body: unknown) => {
        if (active && typeof body === "object" && body !== null && "enabled" in body) {
          setEnabled(body.enabled === true);
        }
      })
      .catch(() => {
        if (active) setEnabled(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function openDemo() {
    setBusy(true);
    setError("");
    try {
      await startDemo();
      router.replace("/dashboard");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Demo is not available right now. Please try again.");
      setBusy(false);
    }
  }

  if (!enabled) return null;

  return (
    <span className="inline-flex flex-col items-start">
      <button type="button" className={className} disabled={busy} onClick={openDemo}>
        {busy ? "Opening demo…" : label}
      </button>
      {error && <span role="alert" className="mt-2 rounded-lg bg-brick-soft px-3 py-2 text-sm text-brick">{error}</span>}
    </span>
  );
}
