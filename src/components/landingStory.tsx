import { Icon } from "@/components/ui";

/** Landing page story: problem → solution → who it is for → why it matters → trust. */

const problems = [
  { icon: "doc", title: "Papers get lost", text: "Prescriptions and reports live in plastic bags, drawers and old files. One move or one rainy day and they are gone." },
  { icon: "screen-smartphone", title: "Scattered everywhere", text: "Some reports are on WhatsApp, some in the gallery, some at the lab. Nothing is in one place when you need it." },
  { icon: "user", title: "Every doctor starts from zero", text: "A new doctor cannot see what was tried before, so patients repeat their story, and sometimes repeat tests." },
  { icon: "people", title: "Families carry the load", text: "Children managing an elderly parent's medicines and reports have no simple way to keep track or share." },
];

const before = [
  "Searching bags of papers before every visit",
  "Forgetting which medicine a past doctor gave",
  "Unreadable handwriting on old prescriptions",
  "Photos of reports lost in chat history",
  "No control over who sees your records",
];

const after = [
  "Every paper scanned once and kept in one timeline",
  "Ask \"what did I take last year?\" and get the answer with its source",
  "AI reads handwriting and flags anything unclear for you to check",
  "Show one QR code; the doctor sees exactly what you chose",
  "Links expire, can be revoked, and every view is recorded on Avalanche",
];

const audiences = [
  { icon: "heart", title: "Patients with ongoing care", text: "Diabetes, heart, thyroid or any long-term condition where history matters at every visit." },
  { icon: "people", title: "Family caregivers", text: "Keep parents' and children's records organised and ready for any doctor or emergency." },
  { icon: "user-following", title: "Elderly patients", text: "No need to remember medicine names or dates. The history is in the phone." },
  { icon: "briefcase", title: "Doctors and clinics", text: "Scan a QR and see a clear summary with the original papers in seconds. No app, no account." },
];

const impact = [
  { icon: "clock", title: "Faster visits", text: "The doctor gets a short, sourced brief instead of a pile of papers." },
  { icon: "shield-check", title: "Safer decisions", text: "Past medicines, allergies and tests are visible, so less is missed or repeated." },
  { icon: "lock", title: "Privacy by design", text: "You decide what is shared and for how long. No medical data is ever put on the blockchain." },
  { icon: "globe", title: "Works from day one", text: "No hospital has to sign up. A phone camera is enough for patients and doctors." },
];

const tech = [
  { icon: "magic-wand", title: "AI that does the work", text: "Gemini reads printed and handwritten documents. Sehat AI searches your records, compares results and prepares a visit brief, then asks you before sharing anything." },
  { icon: "link", title: "Proof on Avalanche", text: "Each document gets a tamper-proof fingerprint and every share is a time-limited permission on the Avalanche Fuji network. Any edited copy is detected." },
  { icon: "wallet", title: "Your wallet, your vault", text: "Connect MetaMask on Fuji. Transactions are sponsored, so you never need to buy crypto to use SehatVault." },
];

function SectionTitle({ id, kicker, title, text }: { id: string; kicker: string; title: string; text?: string }) {
  return (
    <div className="grid gap-4 lg:grid-cols-12">
      <div className="lg:col-span-6">
        <p className="text-sm font-bold uppercase tracking-[0.14em] text-oyster-deep">{kicker}</p>
        <h2 id={id} className="display mt-2 text-[clamp(2rem,4.5vw,3.4rem)]">{title}</h2>
      </div>
      {text && <p className="max-w-xl text-lg text-oyster-deep lg:col-span-6 lg:self-end">{text}</p>}
    </div>
  );
}

function CardGrid({ items, cols = "lg:grid-cols-4" }: { items: { icon: string; title: string; text: string }[]; cols?: string }) {
  return (
    <ul className={`mt-10 grid gap-px overflow-hidden rounded-[1.5rem] border border-line bg-line sm:grid-cols-2 ${cols}`}>
      {items.map((item) => (
        <li key={item.title} className="flex flex-col gap-3 bg-paper p-6">
          <Icon name={item.icon} className="text-2xl text-oyster-deep" />
          <h3 className="font-display text-xl font-bold">{item.title}</h3>
          <p className="leading-relaxed text-oyster-deep">{item.text}</p>
        </li>
      ))}
    </ul>
  );
}

export function Problem() {
  return (
    <section id="problem" aria-labelledby="problem-title" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-16 sm:px-8 sm:py-24">
      <SectionTitle
        id="problem-title"
        kicker="Why we built it"
        title="Your health history does not follow you"
        text="In Pakistan most medical records are on paper and stay with the patient. When they are lost or scattered, every new doctor starts from zero."
      />
      <CardGrid items={problems} />
    </section>
  );
}

export function Solution() {
  return (
    <section aria-labelledby="solution-title" className="border-y border-line bg-paper">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-8 sm:py-24">
        <SectionTitle
          id="solution-title"
          kicker="How SehatVault fixes it"
          title="From a bag of papers to one QR code"
          text="Scan your papers once. SehatVault turns them into a clear medical history you own, and lets you share exactly what a doctor needs."
        />
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          <div className="rounded-[1.5rem] border border-line p-6 sm:p-8">
            <p className="font-display text-xl font-bold text-oyster-deep">Without SehatVault</p>
            <ul className="mt-5 space-y-3">
              {before.map((t) => (
                <li key={t} className="flex gap-3 text-oyster-deep">
                  <Icon name="close" className="mt-1 shrink-0" />
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-[1.5rem] border border-cedar bg-merino p-6 sm:p-8">
            <p className="font-display text-xl font-bold">With SehatVault</p>
            <ul className="mt-5 space-y-3">
              {after.map((t) => (
                <li key={t} className="flex gap-3">
                  <Icon name="check" className="mt-1 shrink-0" />
                  {t}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Audience() {
  return (
    <section id="who" aria-labelledby="who-title" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-16 sm:px-8 sm:py-24">
      <SectionTitle id="who-title" kicker="Who it is for" title="Made for patients, families and doctors" />
      <CardGrid items={audiences} />
    </section>
  );
}

export function Impact() {
  return (
    <section aria-labelledby="impact-title" className="mx-auto max-w-7xl px-4 py-16 sm:px-8 sm:py-24">
      <SectionTitle
        id="impact-title"
        kicker="Why it matters"
        title="Better care starts with a complete history"
        text="When the right information reaches the doctor at the right time, visits are quicker, decisions are safer and patients stay in control."
      />
      <CardGrid items={impact} />
    </section>
  );
}

export function Technology() {
  return (
    <section id="tech" aria-labelledby="tech-title" className="border-y border-line bg-paper">
      <div className="mx-auto max-w-7xl scroll-mt-20 px-4 py-16 sm:px-8 sm:py-24">
        <SectionTitle id="tech-title" kicker="Built on trust" title="Agentic AI plus Avalanche" />
        <CardGrid items={tech} cols="lg:grid-cols-3" />
      </div>
    </section>
  );
}
