import { Icon, MiniBars, Stat } from "@/components/ui";

/** Circular "Scan · Ask · Share" badge from the reference pin, set into the headline's indent. */
export function RotatingBadge({ className = "" }: { className?: string }) {
  const ring = "SCAN · ASK · SHARE · SCAN · ASK · SHARE ·";
  return (
    <span className={`relative size-24 shrink-0 place-items-center sm:size-28 ${className || "inline-grid"}`} aria-hidden="true">
      <svg viewBox="0 0 100 100" className="absolute inset-0 size-full motion-safe:animate-spin-slow">
        <defs>
          <path id="sv-ring" d="M50,50 m-38,0 a38,38 0 1,1 76,0 a38,38 0 1,1 -76,0" />
        </defs>
        <text className="fill-cedar text-[8px] font-bold">
          {/* 2πr for r = 38, so the phrase closes the circle exactly */}
          <textPath href="#sv-ring" textLength="238" lengthAdjust="spacing">{ring}</textPath>
        </text>
      </svg>
      <span className="grid size-12 place-items-center rounded-full border border-line-strong bg-paper text-xl text-cedar sm:size-14">
        <Icon name="camera" />
      </span>
    </span>
  );
}

/** A source chip: every value on the page points back to the paper it came from. */
function Source({ children }: { children: string }) {
  return (
    <span className="chip-data min-h-7 px-2.5 text-xs">
      <Icon name="doc" />
      {children}
    </span>
  );
}

/**
 * The hero's proof: the fictional sample patient's record, read the way SehatVault reads it.
 * Values come from scripts/demo-data.ts (Ayesha Khan, all fictional).
 */
export function SampleRecord() {
  return (
    <section aria-labelledby="sample-record">
      <header className="mb-4 flex items-end justify-between gap-3 border-b border-cedar/70 pb-3">
        <div>
          <h2 id="sample-record" className="font-display text-lg font-bold leading-tight">Ayesha Khan</h2>
          <p className="text-sm text-oyster-deep">14 papers, 2022 to 2026</p>
        </div>
        <span className="badge">Sample patient</span>
      </header>

      <p className="group-label mb-2">Health over time</p>
      <div className="grid grid-cols-2 gap-3">
        <Stat icon="drop" label="HbA1c" value="7.1" unit="%">
          <MiniBars unit="%" bars={[{ label: "2024", value: 8.2 }, { label: "2025", value: 7.5 }, { label: "2026", value: 7.1 }]} />
          <Source>Lab report · Mar 2026</Source>
        </Stat>
        <Stat icon="heart" label="LDL cholesterol" value="110" unit="mg/dL">
          <MiniBars unit="mg/dL" bars={[{ label: "2024", value: 162 }, { label: "2025", value: 128 }, { label: "2026", value: 110 }]} />
          <Source>Lab report · Mar 2026</Source>
        </Stat>
        <Stat icon="pill" label="Medicines now" value="2">
          <p className="text-sm leading-snug text-oyster-deep">Metformin, Atorvastatin</p>
        </Stat>
        <Stat icon="warning" label="Allergy" value="Penicillin" className="[&_.stat-value]:text-xl">
          <p className="text-sm leading-snug text-oyster-deep">Recorded June 2026</p>
        </Stat>
      </div>

      <div className="mt-3 rounded-[var(--radius-card)] border border-line bg-paper p-4">
        <p className="flex items-center gap-2 text-sm font-bold">
          <Icon name="bubble" className="text-data-ink" />
          Sehat AI
        </p>
        <p className="mt-2 text-sm text-oyster-deep">When was my last blood test?</p>
        <p className="mt-1 leading-snug">
          On 10 March 2026. HbA1c was 7.1% and LDL was 110 mg/dL.{" "}
          <Source>Indus Valley Diagnostics</Source>
        </p>
      </div>

      <div className="mt-3 flex items-center justify-between gap-3 rounded-[var(--radius-card)] border border-data-mist bg-data-soft px-4 py-3">
        <p className="flex items-center gap-2 text-sm font-bold text-data-ink">
          <Icon name="qr-code" />
          Shared with a cardiologist
        </p>
        <p className="num text-sm font-bold text-data-ink">Closes in 23 h</p>
      </div>
    </section>
  );
}

/** Small, real fragments of the product that show each step working (all sample data). */
export function StepFragment({ step }: { step: number }) {
  if (step === 0) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src="/demo-samples/prescription.svg" alt="" width={120} height={150} loading="lazy" className="h-28 w-auto rounded-md border border-line bg-paper object-cover object-top" />
    );
  }
  if (step === 1) {
    return (
      <div className="rounded-xl bg-sand p-3 ring-1 ring-kangaroo">
        <p className="flex items-center gap-1.5 text-sm font-bold">Doctor <span className="flex items-center gap-1 text-brick"><Icon name="warning" />check this</span></p>
        <p className="mt-1 rounded-lg border border-oyster bg-paper px-3 py-1.5 text-sm">Dr. S. Malik</p>
      </div>
    );
  }
  if (step === 2) {
    return (
      <ul className="divide-y divide-line rounded-xl border border-line bg-paper text-sm">
        <li className="flex justify-between gap-2 px-3 py-2"><span className="font-bold">Mar 2026</span><span className="text-oyster-deep">Lab report</span></li>
        <li className="flex justify-between gap-2 px-3 py-2"><span className="font-bold">Nov 2025</span><span className="text-oyster-deep">Discharge</span></li>
      </ul>
    );
  }
  if (step === 3) {
    return (
      <p className="text-sm leading-relaxed">
        Last blood test: 10 March 2026{" "}
        <span className="chip-data min-h-7 px-2.5 text-xs"><Icon name="doc" />Lab report</span>
      </p>
    );
  }
  return (
    <div className="flex items-center gap-3">
      <span className="grid size-14 place-items-center rounded-xl border border-line bg-paper text-3xl"><Icon name="qr-code" /></span>
      <span className="chip-data"><Icon name="clock" />Closes in 24 h</span>
    </div>
  );
}
