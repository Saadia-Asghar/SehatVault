import Link from "next/link";
import RedirectIfSignedIn from "@/components/Redirector";
import DemoButton from "@/components/DemoButton";
import { Icon, Wordmark } from "@/components/ui";
import { RotatingBadge, SampleRecord, StepFragment } from "@/components/landing";
import GlassOrb from "@/components/GlassOrb";

const steps = [
  { href: "/upload", title: "Take a photo", text: "Even messy handwriting." },
  { href: "/upload", title: "Check it", text: "Nothing saves until you say OK." },
  { href: "/timeline", title: "See your history", text: "One timeline, every paper." },
  { href: "/agent", title: "Ask", text: "Answers show their source." },
  { href: "/share", title: "Share a QR", text: "It closes by itself." },
];

const controls = [
  { icon: "hourglass", title: "Links end", text: "1 hour, 1 day or 1 week." },
  { icon: "ban", title: "Stop anytime", text: "Revoke with one tap." },
  { icon: "notebook", title: "Every view logged", text: "Nothing happens in secret." },
  { icon: "check", title: "You approve", text: "The AI only suggests." },
];

const questions = [
  { question: "Is my information public?", answer: "No. Only papers you share, while the link is open." },
  { question: "Does the AI give medical advice?", answer: "No. It finds things in your papers. Ask your doctor about treatment." },
  { question: "Does my doctor need an app?", answer: "No. They scan the QR code with their phone camera." },
];

const NOTICE = "Prototype on Avalanche Fuji testnet. Please use sample data only. Not medical advice.";

function SiteHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-merino">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-8">
        <Link href="/" aria-label="SehatVault home" className="shrink-0 rounded-md">
          <Wordmark compact />
        </Link>
        <nav aria-label="Main navigation" className="hidden items-center gap-8 text-[0.95rem] md:flex">
          <Link href="#how" className="hover:underline">How it works</Link>
                    <Link href="#faq" className="hover:underline">Questions</Link>
        </nav>
        <div className="flex items-center gap-0.5 sm:gap-2">
          <Link href="/demo" className="btn-ghost hidden px-3 sm:inline-flex">Demo guide</Link>
          <Link href="/login" className="btn-ghost whitespace-nowrap px-2 sm:px-3">Sign in</Link>
          <Link href="/login?mode=signup" className="btn-primary min-h-11 whitespace-nowrap px-4 sm:px-5">Get started</Link>
        </div>
      </div>
    </header>
  );
}

/** One headline word rising into place, staggered; the last word settles below the baseline like the reference. */
function Rise({ i, drop = false, children }: { i: number; drop?: boolean; children: string }) {
  return (
    <span className="sv-rise-mask">
      <span className={`sv-rise ${drop ? "sv-rise-drop" : ""}`} style={{ animationDelay: `${150 + i * 90}ms` }}>{children}</span>
    </span>
  );
}

function Hero() {
  return (
    <section aria-labelledby="hero-title" className="relative mx-auto grid max-w-7xl items-center gap-8 px-4 pb-12 pt-8 sm:px-8 lg:min-h-[calc(100dvh-4.5rem)] lg:grid-cols-12 lg:gap-12 lg:py-10">
      <p aria-hidden="true" className="display pointer-events-none absolute -left-6 top-1/2 hidden -translate-y-1/2 rotate-180 text-[2.6rem] text-cedar/80 [writing-mode:vertical-rl] min-[1440px]:block">
        SehatVault
      </p>
      <div className="lg:col-span-6">
        <h1 id="hero-title" aria-label="Your medical papers, in one place." className="display text-[clamp(2.4rem,8.4vw,4.4rem)] sm:whitespace-nowrap lg:text-[clamp(3rem,4.6vw,4.4rem)]">
          <span aria-hidden="true" className="block"><Rise i={0}>Your</Rise> <Rise i={1}>medical</Rise></span>
          <span aria-hidden="true" className="flex items-center gap-3 sm:gap-5 sm:pl-[1.1em]">
            <RotatingBadge className="hidden sm:inline-grid" />
            <Rise i={2}>papers,</Rise>
          </span>
          <span aria-hidden="true" className="block"><Rise i={3}>in</Rise> <Rise i={4}>one</Rise> <Rise i={5} drop>place.</Rise></span>
        </h1>
        <p className="mt-6 max-w-md text-lg text-cedar/85 sm:text-xl">Show any doctor your history with one QR code.</p>
        <div className="mt-8 flex flex-wrap items-start gap-3">
          <Link href="/login?mode=signup" className="btn-primary">
            Create free account
            <Icon name="arrow-right" />
          </Link>
          <Link href="/demo" className="btn-secondary">Try the sample</Link>
          <DemoButton className="btn-ghost" />
        </div>
      </div>
      <div className="mx-auto w-full max-w-[34rem] lg:col-span-6">
        <GlassOrb />
      </div>
    </section>
  );
}

function Sample() {
  return (
    <section aria-label="Sample record" className="border-y border-line bg-paper">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-8 sm:py-20 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <h2 className="display text-[clamp(2rem,4.5vw,3.4rem)]">Every number has a source</h2>
          <p className="mt-4 max-w-sm text-lg text-oyster-deep">A sample record, read by SehatVault.</p>
        </div>
        <div className="lg:col-span-7">
          <SampleRecord />
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  return (
    <section id="how" aria-labelledby="how-title" className="mx-auto max-w-7xl px-4 py-16 sm:px-8 sm:py-24">
      <div className="grid gap-6 lg:grid-cols-12">
        <h2 id="how-title" className="display text-[clamp(2rem,4.5vw,3.4rem)] lg:col-span-5">How it works</h2>
        <p className="max-w-xl text-lg text-oyster-deep lg:col-span-6 lg:col-start-7 lg:self-end">
          Five steps, one place.
        </p>
      </div>
      <ol className="mt-12 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-5">
        {steps.map((step, i) => (
          <li key={step.title} className="flex flex-col border-t border-cedar/80 pt-5">
            <Link href={step.href} className="chip min-h-8 self-start px-2.5 text-xs hover:border-rifle" aria-label={`Go to ${step.title.toLowerCase()}`}>
              Go
              <Icon name="arrow-right" className="-rotate-45" />
            </Link>
            <h3 className="display mt-4 min-h-[2.1em] text-[1.55rem] leading-[1.02]">{step.title}</h3>
            <p className="mt-3 leading-relaxed text-oyster-deep">{step.text}</p>
            <div className="mt-auto pt-6" aria-hidden="true">
              <StepFragment step={i} />
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Control() {
  return (
    <section aria-labelledby="control-title" className="mx-auto max-w-7xl px-4 py-16 sm:px-8 sm:py-24">
      <div className="grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <h2 id="control-title" className="display text-[clamp(2rem,4.5vw,3.4rem)]">You stay in control</h2>
        </div>
        <ul className="grid gap-px overflow-hidden rounded-[1.5rem] border border-line bg-line sm:grid-cols-2 lg:col-span-8">
          {controls.map((control) => (
            <li key={control.title} className="flex gap-4 bg-paper p-6">
              <Icon name={control.icon} className="mt-1 text-2xl text-oyster-deep" />
              <div>
                <h3 className="font-display text-xl font-bold">{control.title}</h3>
                <p className="mt-1 text-oyster-deep">{control.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Faq() {
  return (
    <section id="faq" aria-labelledby="faq-title" className="border-t border-line bg-paper">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-8 sm:py-24 lg:grid-cols-12">
        <h2 id="faq-title" className="display text-[clamp(2rem,4.5vw,3.4rem)] lg:col-span-4">Questions</h2>
        <div className="divide-y divide-line border-y border-line lg:col-span-8">
          {questions.map((item) => (
            <details key={item.question} className="group py-1">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 rounded-md py-3 text-lg font-bold [&::-webkit-details-marker]:hidden">
                {item.question}
                <Icon name="plus" className="shrink-0 text-oyster-deep transition-transform duration-200 group-open:rotate-45" />
              </summary>
              <p className="max-w-2xl pb-5 leading-relaxed text-oyster-deep">{item.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

function Closing() {
  return (
    <section aria-labelledby="closing-title" className="mx-auto max-w-7xl px-4 py-20 sm:px-8 sm:py-28">
      <h2 id="closing-title" className="display max-w-4xl text-[clamp(2.2rem,6vw,4.6rem)]">Your medical history should follow you.</h2>
      <div className="mt-10 flex flex-wrap gap-3">
        <Link href="/login?mode=signup" className="btn-primary">
          Create free account
          <Icon name="arrow-right" />
        </Link>
        <Link href="/demo" className="btn-secondary">Try the sample</Link>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <>
      <RedirectIfSignedIn />
      <div className="min-h-dvh">
        <SiteHeader />
        <main>
          <Hero />
          <Sample />
          <HowItWorks />
          <Control />
          <Faq />
          <Closing />
        </main>
        <footer className="border-t border-line">
          <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-6 text-sm text-oyster-deep sm:flex-row sm:items-center sm:justify-between sm:px-8">
            <p>{NOTICE}</p>
            <nav aria-label="Footer navigation" className="flex gap-5">
              <Link href="/demo" className="underline">Demo guide</Link>
              <Link href="/login" className="underline">Sign in</Link>
              <Link href="/privacy" className="underline">Privacy</Link>
            </nav>
          </div>
        </footer>
      </div>
    </>
  );
}
