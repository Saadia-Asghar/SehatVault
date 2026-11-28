import type { Metadata } from "next";
import Link from "next/link";
import DemoButton from "@/components/DemoButton";
import CopyQuestion from "@/components/CopyQuestion";
import { Logo } from "@/components/AppShell";

export const metadata: Metadata = {
  title: "Judges' guide | SehatVault",
  description: "A quick, guided tour of the SehatVault sample account.",
  robots: { index: true, follow: true },
};

const sampleFiles = [
  { label: "Prescription", href: "/demo-samples/prescription.svg" },
  { label: "Lab report", href: "/demo-samples/lab-report.svg" },
  { label: "Handwritten note", href: "/demo-samples/handwritten-note.svg" },
];

const questions = [
  "When was my last blood test?",
  "Which doctor treated my stomach problem?",
  "I'm seeing a cardiologist tomorrow. Prepare my history and share it for 24 hours.",
];

export default function DemoGuide() {
  const configuredAddress = process.env.NEXT_PUBLIC_CONTRACT_ADDRESS?.trim() ?? "";
  const contractAddress = /^0x[a-fA-F0-9]{40}$/.test(configuredAddress) ? configuredAddress : null;

  return (
    <div className="min-h-dvh bg-brand-bg text-brand-ink">
      <header className="border-b border-teal-100 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3">
          <Link href="/" aria-label="SehatVault home"><Logo /></Link>
          <Link href="/" className="text-sm font-semibold text-brand underline">Home</Link>
        </div>
      </header>

      <main className="mx-auto flex max-w-4xl flex-col gap-8 px-4 py-8 sm:py-12">
        <section className="card space-y-5 border-teal-200 p-6 sm:p-8">
          <p className="badge w-fit bg-amber-100 text-amber-900">Judges&apos; guide · fictional sample account</p>
          <div className="space-y-3">
            <h1 className="font-display text-3xl font-extrabold leading-tight text-brand-ink sm:text-4xl">
              Try SehatVault in 3 minutes
            </h1>
            <p className="max-w-2xl leading-relaxed text-slate-600">
              Open the preloaded sample account and follow the steps below. No email or sign-up is needed. Please use sample data only.
            </p>
          </div>
          <DemoButton
            label="Open the demo account"
            className="btn-primary w-full text-lg sm:w-auto"
          />
        </section>
        <section aria-labelledby="tour-heading" className="space-y-4">
          <h2 id="tour-heading" className="font-display text-2xl font-extrabold">Your guided tour</h2>
          <ol className="space-y-4">
            <li className="card flex gap-4">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand text-sm font-bold text-white">1</span>
              <div className="space-y-2">
                <h3 className="font-display text-lg font-bold">Timeline</h3>
                <p className="text-sm leading-relaxed text-slate-600">See 4 years of health history for a sample patient, Ayesha Khan.</p>
                <Link href="/timeline" className="text-sm font-semibold text-brand underline">Open the timeline</Link>
              </div>
            </li>
            <li className="card flex gap-4">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand text-sm font-bold text-white">2</span>
              <div className="space-y-2">
                <h3 className="font-display text-lg font-bold">Scan</h3>
                <p className="text-sm leading-relaxed text-slate-600">Upload any photo of a prescription. Sample files are ready if you need them:</p>
                <ul className="flex flex-wrap gap-3 text-sm font-semibold text-brand">
                  {sampleFiles.map((file) => (
                    <li key={file.href}>
                      <a href={file.href} download className="underline">{file.label} sample</a>
                    </li>
                  ))}
                </ul>
                <Link href="/upload" className="text-sm font-semibold text-brand underline">Open Scan</Link>
              </div>
            </li>
            <li className="card flex gap-4">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand text-sm font-bold text-white">3</span>
              <div className="min-w-0 flex-1 space-y-2">
                <h3 className="font-display text-lg font-bold">Ask Sehat AI</h3>
                <p className="text-sm leading-relaxed text-slate-600">Tap a question to copy it, then paste it into the chat.</p>
                <div className="space-y-2">
                  {questions.map((question) => <CopyQuestion key={question} question={question} />)}
                </div>
                <Link href="/agent" className="inline-block text-sm font-semibold text-brand underline">Open Sehat AI</Link>
              </div>
            </li>
            <li className="card flex gap-4">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand text-sm font-bold text-white">4</span>
              <div className="space-y-2">
                <h3 className="font-display text-lg font-bold">Approve the share and show the QR</h3>
                <p className="text-sm leading-relaxed text-slate-600">Review the records, approve the share, and show its QR code. Open it in a private/incognito window to see what a doctor sees, with no login.</p>
                <Link href="/share" className="text-sm font-semibold text-brand underline">Open Share</Link>
              </div>
            </li>
            <li className="card flex gap-4">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand text-sm font-bold text-white">5</span>
              <div className="space-y-2">
                <h3 className="font-display text-lg font-bold">Revoke the share</h3>
                <p className="text-sm leading-relaxed text-slate-600">Revoke it, then refresh the doctor window to see that access has been removed.</p>
                <Link href="/share" className="text-sm font-semibold text-brand underline">Manage shares</Link>
              </div>
            </li>
            <li className="card flex gap-4">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand text-sm font-bold text-white">6</span>
              <div className="space-y-2">
                <h3 className="font-display text-lg font-bold">Privacy page</h3>
                <p className="text-sm leading-relaxed text-slate-600">See what is stored on the blockchain—no medical data.</p>
                <Link href="/privacy" className="text-sm font-semibold text-brand underline">Read about privacy</Link>
              </div>
            </li>
          </ol>
        </section>

        <section className="rounded-2xl border border-teal-200 bg-white p-5 sm:p-6" aria-labelledby="blockchain-heading">
          <h2 id="blockchain-heading" className="font-display text-xl font-extrabold">What&apos;s on the blockchain</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Only opaque IDs, tamper-proof file hashes, and sharing status and timestamps. Names, prescriptions, diagnoses, and other medical details are never stored there.
          </p>
          {contractAddress ? (
            <a
              href={`https://testnet.snowtrace.io/address/${contractAddress}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-block break-all text-sm font-semibold text-brand underline"
            >
              View the contract on Avalanche Fuji
            </a>
          ) : (
            <p className="mt-3 text-sm text-slate-500">The Fuji contract address is not configured for this build.</p>
          )}
        </section>
      </main>
    </div>
  );
}
