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
    <div className="min-h-dvh bg-merino text-cedar">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3">
          <Link href="/" aria-label="SehatVault home"><Logo /></Link>
          <Link href="/" className="btn-ghost px-3 text-sm"><i className="icon-home" aria-hidden="true" />Home</Link>
        </div>
      </header>

      <main className="mx-auto flex max-w-4xl flex-col gap-8 px-4 py-8 sm:py-12">
        <section className="space-y-6">
          <p className="badge w-fit">Judges&apos; guide · fictional sample account</p>
          <div className="space-y-4">
            <h1 className="display text-[clamp(2.6rem,7vw,4.6rem)]">
              Try SehatVault in 3 minutes
            </h1>
            <p className="max-w-2xl text-lg leading-relaxed text-cedar/80">
              Open the preloaded sample account and follow the steps below. No email or sign-up is needed. Please use sample data only.
            </p>
          </div>
          <DemoButton
            label="Open the demo account"
            className="btn-primary w-full sm:w-auto"
          />
        </section>
        <section aria-labelledby="tour-heading" className="space-y-4">
          <h2 id="tour-heading" className="group-label">Your guided tour</h2>
          <ol className="rounded-[1.5rem] border border-line bg-paper px-5 sm:px-8">
            <li className="flex gap-5 border-t border-line py-6 first:border-t-0">
              <span className="num grid size-10 shrink-0 place-items-center rounded-full border border-cedar font-display text-lg font-bold" aria-hidden="true">1</span>
              <div className="space-y-2">
                <h3 className="font-display text-xl font-bold">Timeline</h3>
                <p className="leading-relaxed text-cedar/80">See 4 years of health history for a sample patient, Ayesha Khan.</p>
                <Link href="/timeline" className="btn-secondary min-h-10 px-4 text-sm">Open the timeline<i className="icon-arrow-right" aria-hidden="true" /></Link>
              </div>
            </li>
            <li className="flex gap-5 border-t border-line py-6 first:border-t-0">
              <span className="num grid size-10 shrink-0 place-items-center rounded-full border border-cedar font-display text-lg font-bold" aria-hidden="true">2</span>
              <div className="space-y-2">
                <h3 className="font-display text-xl font-bold">Scan</h3>
                <p className="leading-relaxed text-cedar/80">Upload any photo of a prescription. Sample files are ready if you need them:</p>
                <ul className="flex flex-wrap gap-3 text-sm font-bold text-cedar">
                  {sampleFiles.map((file) => (
                    <li key={file.href}>
                      <a href={file.href} download className="underline">{file.label} sample</a>
                    </li>
                  ))}
                </ul>
                <Link href="/upload" className="btn-secondary min-h-10 px-4 text-sm">Open Scan<i className="icon-arrow-right" aria-hidden="true" /></Link>
              </div>
            </li>
            <li className="flex gap-5 border-t border-line py-6 first:border-t-0">
              <span className="num grid size-10 shrink-0 place-items-center rounded-full border border-cedar font-display text-lg font-bold" aria-hidden="true">3</span>
              <div className="min-w-0 flex-1 space-y-2">
                <h3 className="font-display text-xl font-bold">Ask Sehat AI</h3>
                <p className="leading-relaxed text-cedar/80">Tap a question to copy it, then paste it into the chat.</p>
                <div className="space-y-2">
                  {questions.map((question) => <CopyQuestion key={question} question={question} />)}
                </div>
                <Link href="/agent" className="btn-secondary min-h-10 px-4 text-sm">Open Sehat AI<i className="icon-arrow-right" aria-hidden="true" /></Link>
              </div>
            </li>
            <li className="flex gap-5 border-t border-line py-6 first:border-t-0">
              <span className="num grid size-10 shrink-0 place-items-center rounded-full border border-cedar font-display text-lg font-bold" aria-hidden="true">4</span>
              <div className="space-y-2">
                <h3 className="font-display text-xl font-bold">Approve the share and show the QR</h3>
                <p className="leading-relaxed text-cedar/80">Review the records, approve the share, and show its QR code. Open it in a private/incognito window to see what a doctor sees, with no login.</p>
                <Link href="/share" className="btn-secondary min-h-10 px-4 text-sm">Open Share<i className="icon-arrow-right" aria-hidden="true" /></Link>
              </div>
            </li>
            <li className="flex gap-5 border-t border-line py-6 first:border-t-0">
              <span className="num grid size-10 shrink-0 place-items-center rounded-full border border-cedar font-display text-lg font-bold" aria-hidden="true">5</span>
              <div className="space-y-2">
                <h3 className="font-display text-xl font-bold">Revoke the share</h3>
                <p className="leading-relaxed text-cedar/80">Revoke it, then refresh the doctor window to see that access has been removed.</p>
                <Link href="/share" className="btn-secondary min-h-10 px-4 text-sm">Manage shares<i className="icon-arrow-right" aria-hidden="true" /></Link>
              </div>
            </li>
            <li className="flex gap-5 border-t border-line py-6 first:border-t-0">
              <span className="num grid size-10 shrink-0 place-items-center rounded-full border border-cedar font-display text-lg font-bold" aria-hidden="true">6</span>
              <div className="space-y-2">
                <h3 className="font-display text-xl font-bold">Privacy page</h3>
                <p className="leading-relaxed text-cedar/80">See what is stored on the blockchain. It never holds medical data.</p>
                <Link href="/privacy" className="btn-secondary min-h-10 px-4 text-sm">Read about privacy<i className="icon-arrow-right" aria-hidden="true" /></Link>
              </div>
            </li>
          </ol>
        </section>

        <section className="panel-data" aria-labelledby="blockchain-heading">
          <h2 id="blockchain-heading" className="flex items-center gap-2 font-display text-xl font-bold"><i className="icon-shield text-oyster-deep" aria-hidden="true" />What&apos;s on the blockchain</h2>
          <p className="mt-2 leading-relaxed text-cedar/80">
            Only opaque IDs, tamper-proof file hashes, and sharing status and timestamps. Names, prescriptions, diagnoses, and other medical details are never stored there.
          </p>
          {contractAddress ? (
            <a
              href={`https://testnet.snowtrace.io/address/${contractAddress}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-block break-all text-sm font-bold text-cedar underline"
            >
              View the contract on Avalanche Fuji
            </a>
          ) : (
            <p className="mt-3 text-sm text-oyster-deep">The Fuji contract address is not configured for this build.</p>
          )}
        </section>
      </main>
    </div>
  );
}
