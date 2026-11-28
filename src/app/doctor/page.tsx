"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Icon, Wordmark } from "@/components/ui";

type Detector = { detect(source: HTMLVideoElement): Promise<{ rawValue: string }[]> };
type DetectorCtor = new (opts: { formats: string[] }) => Detector;

/** Turns a scanned/pasted SehatVault share link into an in-app path, or null if it is not one. */
function sharePath(text: string): string | null {
  const trimmed = text.trim();
  try {
    const url = new URL(trimmed, window.location.origin);
    const m = url.pathname.match(/^\/s\/[A-Za-z0-9_-]{16,}$/);
    return m ? url.pathname : null;
  } catch {
    return null;
  }
}

function Scanner({ onFound }: { onFound: (path: string) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [status, setStatus] = useState<"idle" | "scanning" | "unsupported" | "denied">("idle");

  const start = useCallback(async () => {
    const Ctor = (window as unknown as { BarcodeDetector?: DetectorCtor }).BarcodeDetector;
    if (!Ctor || !navigator.mediaDevices?.getUserMedia) {
      setStatus("unsupported");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      const video = videoRef.current;
      if (!video) return;
      video.srcObject = stream;
      await video.play();
      setStatus("scanning");
      const detector = new Ctor({ formats: ["qr_code"] });
      const tick = async () => {
        if (!video.srcObject) return;
        try {
          const codes = await detector.detect(video);
          const path = codes.map((c) => sharePath(c.rawValue)).find(Boolean);
          if (path) {
            stream.getTracks().forEach((t) => t.stop());
            video.srcObject = null;
            onFound(path);
            return;
          }
        } catch {
          /* keep scanning */
        }
        setTimeout(tick, 300);
      };
      tick();
    } catch {
      setStatus("denied");
    }
  }, [onFound]);

  useEffect(() => {
    const video = videoRef.current;
    return () => {
      const stream = video?.srcObject as MediaStream | null;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  return (
    <div className="space-y-3">
      <div className={`overflow-hidden rounded-2xl border border-line bg-cedar/5 ${status === "scanning" ? "" : "hidden"}`}>
        <video ref={videoRef} className="aspect-square w-full object-cover" muted playsInline />
      </div>
      {status !== "scanning" && (
        <button onClick={start} className="btn-primary w-full justify-center">
          <Icon name="camera" />
          Scan patient QR
        </button>
      )}
      {status === "scanning" && <p className="text-center text-sm text-oyster-deep">Point the camera at the patient&apos;s SehatVault QR code.</p>}
      {status === "unsupported" && (
        <p className="text-sm text-oyster-deep">This browser cannot scan here. Use your phone&apos;s normal camera app on the QR, or paste the link below.</p>
      )}
      {status === "denied" && <p className="text-sm text-red-700">Camera permission was blocked. Allow the camera, or paste the link below.</p>}
    </div>
  );
}

const steps = [
  { icon: "screen-smartphone", title: "Patient shows a QR", text: "They choose which papers to share and for how long, then show the QR from their phone." },
  { icon: "camera", title: "You scan it", text: "Use this page or your phone camera. No app to install and no account needed to view." },
  { icon: "doc", title: "See the history", text: "A short brief with sources, the medicines and tests, and every original document." },
  { icon: "shield", title: "Checked on Avalanche", text: "Records only open while the SehatVault contract says the share is active. Each view is logged." },
];

export default function DoctorPage() {
  const router = useRouter();
  const [link, setLink] = useState("");
  const [error, setError] = useState("");
  const open = useCallback((path: string) => router.push(path), [router]);

  function submitLink(e: React.FormEvent) {
    e.preventDefault();
    const path = sharePath(link);
    if (!path) {
      setError("That is not a SehatVault share link. It should look like https://…/s/abc123…");
      return;
    }
    open(path);
  }

  return (
    <div className="min-h-dvh">
      <header className="border-b border-line bg-merino">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-8">
          <Link href="/" aria-label="SehatVault home" className="rounded-md">
            <Wordmark compact />
          </Link>
          <div className="flex items-center gap-2 text-sm">
            <Link href="/" className="btn-ghost px-3">For patients</Link>
            <Link href="/login" className="btn-secondary px-3 py-2">Sign in</Link>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-10 px-4 py-10 sm:px-8 lg:grid-cols-12 lg:py-16">
        <section className="lg:col-span-7">
          <p className="text-sm font-bold uppercase tracking-[0.14em] text-oyster-deep">For doctors</p>
          <h1 className="display mt-2 text-[clamp(2.2rem,5vw,3.8rem)]">See your patient&apos;s history in seconds</h1>
          <p className="mt-4 max-w-xl text-lg text-oyster-deep">
            When a patient shares their SehatVault QR, you get their relevant prescriptions, reports and a cited summary, right
            in this app. Read-only, time-limited and verified on Avalanche.
          </p>

          <ol className="mt-10 grid gap-6 sm:grid-cols-2">
            {steps.map((s, i) => (
              <li key={s.title} className="border-t border-cedar/80 pt-4">
                <div className="flex items-center gap-2 text-oyster-deep">
                  <Icon name={s.icon} className="text-xl" />
                  <span className="text-sm font-bold">Step {i + 1}</span>
                </div>
                <h2 className="mt-2 font-display text-xl font-bold">{s.title}</h2>
                <p className="mt-1 text-oyster-deep">{s.text}</p>
              </li>
            ))}
          </ol>

          <div className="mt-10 rounded-[1.5rem] border border-line bg-paper p-6">
            <h2 className="font-display text-xl font-bold">Want to add notes to a patient&apos;s record?</h2>
            <p className="mt-2 text-oyster-deep">
              Verified doctors can add a consultation note or prescription to a shared record. The patient approves it before it
              joins their timeline, and it is marked as added by a verified doctor.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link href="/doctor/register" className="btn-primary">Register as a verified doctor</Link>
              <Link href="/login" className="btn-secondary">Doctor sign in</Link>
            </div>
          </div>
        </section>

        <aside className="lg:col-span-5">
          <div className="card space-y-5 lg:sticky lg:top-8">
            <div>
              <h2 className="font-display text-2xl font-bold">Open a patient share</h2>
              <p className="mt-1 text-sm text-oyster-deep">Scan the QR the patient shows you.</p>
            </div>
            <Scanner onFound={open} />
            <form onSubmit={submitLink} className="space-y-2 border-t border-line pt-5">
              <label htmlFor="share-link" className="label">Or paste the share link</label>
              <input
                id="share-link"
                className="input"
                placeholder="https://sehat-vault.vercel.app/s/…"
                value={link}
                onChange={(e) => {
                  setLink(e.target.value);
                  setError("");
                }}
              />
              {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
              <button className="btn-secondary w-full justify-center">Open records</button>
            </form>
            <p className="text-xs text-oyster-deep">Not medical advice. Information comes from documents uploaded by the patient.</p>
          </div>
        </aside>
      </main>
    </div>
  );
}
