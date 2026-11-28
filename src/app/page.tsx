import Link from "next/link";
import { Logo } from "@/components/AppShell";
import RedirectIfSignedIn from "@/components/Redirector";
import DemoButton from "@/components/DemoButton";

const steps = [
  {
    icon: "📷",
    title: "Take a photo",
    text: "Snap a picture of a prescription or report. Even messy handwriting is fine.",
  },
  {
    icon: "👀",
    title: "Check what it found",
    text: "The app reads the page and highlights words it is unsure about. Nothing is saved until you say OK.",
  },
  {
    icon: "🗂️",
    title: "Your history grows",
    text: "Each paper joins one simple timeline, so it is easier to remember what happened and when.",
  },
  {
    icon: "💬",
    title: "Ask in plain words",
    text: "Ask questions in plain words. Answers come only from your papers, with the original shown as proof. Urdu is supported.",
  },
  {
    icon: "🔗",
    title: "Choose what to share",
    text: "Pick the papers and how long to share them. Your doctor can open one QR code with a normal phone camera—no app or account needed. The link closes by itself.",
  },
];

const controls = [
  { title: "Access that ends", text: "Choose 1 hour, 1 day or 1 week." },
  { title: "Stop it anytime", text: "Revoke a link whenever you want." },
  { title: "Every look is recorded", text: "The time is written down, so nothing happens in secret." },
  { title: "You approve everything", text: "The AI can suggest papers, but only you can press the share button." },
];

const questions = [
  {
    question: "Is my medical information public?",
    answer: "No. Your papers stay in your account. A doctor can see only the papers you choose to share while your link is active.",
  },
  {
    question: "What is “Avalanche” and why is it mentioned?",
    answer: "It is like a public record book that nobody can secretly edit. Only a tamper-proof stamp and sharing times are stored there—never your name, medicines or diagnoses.",
  },
  {
    question: "Does the AI give medical advice?",
    answer: "No. It can help you find information in your papers, but it does not tell you what treatment to take. Please ask your doctor about medical decisions.",
  },
  {
    question: "What if the AI reads handwriting wrong?",
    answer: "You check and correct the words before saving. The original photo is kept so you can look at it again.",
  },
  {
    question: "Does my doctor need to install anything?",
    answer: "No. Your doctor scans the QR code with the phone camera they already have. They do not need an app or an account.",
  },
  {
    question: "Does it cost anything?",
    answer: "This is a free prototype. Please use sample data only.",
  },
];

export default function Home() {
  return (
    <>
      <RedirectIfSignedIn />
      <div className="min-h-dvh bg-brand-bg text-brand-ink">
        <header className="sticky top-0 z-20 border-b border-teal-100 bg-brand-bg/95 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <Link href="/" aria-label="SehatVault home" className="shrink-0">
              <Logo />
            </Link>
            <nav aria-label="Main navigation" className="hidden items-center gap-6 text-sm md:flex">
              <Link href="#how" className="hover:text-brand focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand">How it works</Link>
              <Link href="#faq" className="hover:text-brand focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand">Questions</Link>
            </nav>
            <div className="flex items-center gap-1 sm:gap-3">
              <Link href="/demo" className="rounded-lg px-1 py-2 text-xs font-semibold text-brand hover:bg-teal-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand sm:px-2 sm:text-sm">
                Demo guide
              </Link>
              <Link href="/login" className="rounded-lg px-1 py-2 text-xs font-semibold text-brand hover:bg-teal-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand sm:px-2 sm:text-sm">
                Sign in
              </Link>
              <Link href="/login?mode=signup" className="btn-primary whitespace-nowrap px-2 py-2 text-xs sm:px-3 sm:text-sm">
                Get started
              </Link>
            </div>
          </div>
        </header>

        <main>
          <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-2 lg:gap-16 lg:py-24">
            <div className="space-y-6">
              <span className="badge bg-white text-brand shadow-sm">Free to try · Works on any phone</span>
              <h1 className="font-display text-4xl font-extrabold leading-tight text-brand-ink sm:text-5xl">
                All your medical papers, safe in one place.
              </h1>
              <p className="max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
                Stop carrying bags of prescriptions from place to place. Keep your history together and show it to any doctor with one QR code.
              </p>
              <div className="flex flex-col gap-3 sm:flex-row">
                <Link href="/login?mode=signup" className="btn-primary text-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
                  Create free account
                </Link>
                <Link href="#how" className="btn-secondary text-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
                  See how it works
                </Link>
                <DemoButton className="btn-secondary text-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand" />
              </div>
              <p className="text-xs leading-relaxed text-slate-500">
                This is a prototype on Avalanche Fuji testnet. Please use sample data only. Not medical advice.
              </p>
            </div>

            <div aria-hidden="true" className="mx-auto w-full max-w-sm">
              <div className="rounded-[2rem] border-[7px] border-brand-ink bg-white p-3 shadow-2xl">
                <div className="mx-auto mb-4 h-1.5 w-16 rounded-full bg-slate-200" />
                <div className="space-y-4 rounded-3xl bg-brand-bg p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-display font-bold text-brand-ink">My timeline</span>
                    <span className="badge bg-white text-brand">Sample</span>
                  </div>
                  <div className="space-y-3 border-l-2 border-teal-200 pl-3">
                    <div className="rounded-xl bg-white p-3 shadow-sm">
                      <p className="text-xs font-semibold text-brand">Mar 2023 · Prescription</p>
                      <p className="mt-1 text-sm font-semibold">Fever and cough</p>
                      <p className="text-xs text-slate-500">Dr. Ahmed · PIMS</p>
                      <p className="mt-2 text-xs text-slate-600">Augmentin · 5 days</p>
                    </div>
                    <div className="rounded-xl bg-white p-3 shadow-sm">
                      <p className="text-xs font-semibold text-brand">Aug 2024 · Lab report</p>
                      <p className="mt-1 text-sm font-semibold">Routine blood test</p>
                      <p className="text-xs text-slate-500">Sample City Lab</p>
                    </div>
                    <div className="rounded-xl bg-white p-3 shadow-sm">
                      <p className="text-xs font-semibold text-brand">Feb 2025 · Visit</p>
                      <p className="mt-1 text-sm font-semibold">Follow-up check</p>
                      <p className="text-xs text-slate-500">Dr. Khan · Family Clinic</p>
                    </div>
                  </div>
                  <button type="button" tabIndex={-1} className="w-full rounded-xl bg-brand px-3 py-3 text-sm font-semibold text-white">
                    Show my records (QR)
                  </button>
                </div>
              </div>
            </div>
          </section>

          <section className="bg-white py-14 sm:py-20">
            <div className="mx-auto max-w-4xl px-4 sm:px-6">
              <h2 className="font-display text-3xl font-extrabold text-brand-ink">Sound familiar?</h2>
              <p className="mt-5 text-lg leading-relaxed text-slate-600">
                A prescription gets lost. A test result is at home, but you are at another clinic. You try to remember which medicine you took and when. SehatVault keeps all of it together, so you never start from zero again.
              </p>
            </div>
          </section>

          <section id="how" className="scroll-mt-24 py-14 sm:py-20">
            <div className="mx-auto max-w-6xl px-4 sm:px-6">
              <div className="mx-auto mb-9 max-w-2xl text-center">
                <h2 className="font-display text-3xl font-extrabold text-brand-ink">How it works</h2>
                <p className="mt-3 text-slate-600">A few simple steps to keep your papers together and share them when you choose.</p>
              </div>
              <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                {steps.map((step, index) => (
                  <li key={step.title} className="card">
                    <span aria-hidden="true" className="text-2xl">{step.icon}</span>
                    <p className="mt-3 text-xs font-bold uppercase tracking-wide text-brand">Step {index + 1}</p>
                    <h3 className="mt-1 font-display text-lg font-bold text-brand-ink">{step.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">{step.text}</p>
                  </li>
                ))}
              </ol>
            </div>
          </section>

          <section className="bg-brand-ink py-14 text-white sm:py-20">
            <div className="mx-auto max-w-6xl px-4 sm:px-6">
              <div className="mb-8 max-w-2xl">
                <p className="text-sm font-semibold uppercase tracking-wide text-teal-200">Simple at your next visit</p>
                <h2 className="mt-2 font-display text-3xl font-extrabold">At the doctor&apos;s office</h2>
              </div>
              <ol className="grid gap-4 md:grid-cols-3">
                <li className="rounded-2xl border border-white/15 bg-white/10 p-5">
                  <span className="text-2xl" aria-hidden="true">📲</span>
                  <h3 className="mt-3 font-display text-lg font-bold">Open and tap Share</h3>
                  <p className="mt-2 text-sm leading-relaxed text-teal-50">Choose the papers you want your doctor to see and how long the link should work.</p>
                </li>
                <li className="rounded-2xl border border-white/15 bg-white/10 p-5">
                  <span className="text-2xl" aria-hidden="true">📷</span>
                  <h3 className="mt-3 font-display text-lg font-bold">Your doctor scans the code</h3>
                  <p className="mt-2 text-sm leading-relaxed text-teal-50">They use the normal camera on their phone. No app to install.</p>
                </li>
                <li className="rounded-2xl border border-white/15 bg-white/10 p-5">
                  <span className="text-2xl" aria-hidden="true">⏱️</span>
                  <h3 className="mt-3 font-display text-lg font-bold">The link closes on time</h3>
                  <p className="mt-2 text-sm leading-relaxed text-teal-50">Your doctor can look at your history but cannot change it. Access ends when the time is up.</p>
                </li>
              </ol>
            </div>
          </section>

          <section className="py-14 sm:py-20">
            <div className="mx-auto max-w-6xl px-4 sm:px-6">
              <div className="mb-8 max-w-2xl">
                <h2 className="font-display text-3xl font-extrabold text-brand-ink">You stay in control</h2>
                <p className="mt-3 text-slate-600">You choose what goes in and who gets to see it.</p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {controls.map((control) => (
                  <article key={control.title} className="card">
                    <h3 className="font-display text-lg font-bold text-brand-ink">{control.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">{control.text}</p>
                  </article>
                ))}
              </div>
            </div>
          </section>

          <section id="faq" className="scroll-mt-24 bg-white py-14 sm:py-20">
            <div className="mx-auto max-w-3xl px-4 sm:px-6">
              <h2 className="mb-6 font-display text-3xl font-extrabold text-brand-ink">Questions people ask</h2>
              <div className="space-y-3">
                {questions.map((item) => (
                  <details key={item.question} className="rounded-xl border border-teal-100 bg-white p-4">
                    <summary className="cursor-pointer font-semibold text-brand-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand">
                      {item.question}
                    </summary>
                    <p className="mt-3 text-sm leading-relaxed text-slate-600">{item.answer}</p>
                  </details>
                ))}
              </div>
            </div>
          </section>

          <section className="px-4 py-12 sm:px-6 sm:py-16">
            <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-5 rounded-3xl bg-brand px-6 py-8 text-white sm:flex-row sm:items-center sm:px-10 sm:py-10">
              <h2 className="font-display text-2xl font-extrabold sm:text-3xl">Your medical history should follow you.</h2>
              <div className="flex flex-wrap gap-3">
                <Link href="/login?mode=signup" className="inline-flex shrink-0 rounded-xl bg-white px-5 py-3 font-semibold text-brand hover:bg-teal-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
                  Create free account
                </Link>
                <DemoButton className="inline-flex shrink-0 rounded-xl border border-white/70 px-5 py-3 font-semibold text-white hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white" />
              </div>
            </div>
          </section>
        </main>

        <footer className="border-t border-teal-100 bg-white">
          <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <p>Prototype on Avalanche Fuji testnet. Please use sample data only. Not medical advice.</p>
            <nav aria-label="Footer navigation" className="flex gap-4">
              <Link href="/login" className="text-brand underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand">Sign in</Link>
              <Link href="/privacy" className="text-brand underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand">Privacy</Link>
            </nav>
          </div>
        </footer>
      </div>
    </>
  );
}
