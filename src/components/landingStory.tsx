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

const compare: { q: string; drive: string; db: string; chain: string }[] = [
  { q: "Who controls the record of changes?", drive: "Google", db: "The app owner", chain: "Nobody alone: the public Avalanche ledger" },
  { q: "Can a file be silently edited?", drive: "Yes, by the owner", db: "Yes, by an admin", chain: "No. Its fingerprint is on-chain, so any change is detected" },
  { q: "Can access be granted for 24 hours and enforced?", drive: "Only by trusting the link", db: "Only by trusting the server", chain: "Yes. Expiry lives in the SehatVault contract" },
  { q: "Proof that a doctor opened it?", drive: "Hidden in private logs", db: "Logs an admin can delete", chain: "A ShareAccessed event anyone can verify" },
  { q: "Does revoking really stop access?", drive: "Depends on settings", db: "Depends on the server", chain: "Yes. The contract marks it revoked and the QR stops working" },
];

const flow = [
  { n: "01", title: "Connect MetaMask on Fuji", text: "Your wallet unlocks on-chain features. Without it the app is only an off-chain preview." },
  { n: "02", title: "Fingerprint every document", text: "registerRecord stores a salted hash of each file on Avalanche. No medical data, only proof." },
  { n: "03", title: "QR = a contract permission", text: "createShare writes a time-limited permission. No contract transaction, no QR." },
  { n: "04", title: "Doctor scans, contract decides", text: "isShareActive is checked on-chain before any record is shown, and logAccess records the visit." },
  { n: "05", title: "Revoke in one tap", text: "revokeShare closes the permission on-chain. The link dies everywhere instantly." },
];

/** For judges: why the Avalanche contract is the core of SehatVault, not a database or Google Drive. */
export function WhyAvalanche() {
  return (
    <section id="avalanche" aria-labelledby="avalanche-title" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-16 sm:px-8 sm:py-24">
      <SectionTitle
        id="avalanche-title"
        kicker="Powered by Avalanche Fuji"
        title="The contract is the vault, not a folder"
        text="Google Drive and normal databases ask you to trust whoever runs them. SehatVault puts the proof and the permissions in a smart contract on Avalanche C-Chain, so the rules are enforced by code anyone can check."
      />

      <ol className="mt-10 grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-5">
        {flow.map((s) => (
          <li key={s.n} className="border-t border-cedar/80 pt-4">
            <p className="font-display text-sm font-bold text-oyster-deep">{s.n}</p>
            <h3 className="mt-2 font-display text-lg font-bold">{s.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-oyster-deep">{s.text}</p>
          </li>
        ))}
      </ol>

      <div className="mt-12 overflow-x-auto rounded-[1.5rem] border border-line">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-paper">
            <tr>
              <th className="p-4 font-bold">Question</th>
              <th className="p-4 font-bold text-oyster-deep">Google Drive</th>
              <th className="p-4 font-bold text-oyster-deep">Normal database app</th>
              <th className="p-4 font-bold">SehatVault on Avalanche</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {compare.map((row) => (
              <tr key={row.q}>
                <td className="p-4 font-semibold">{row.q}</td>
                <td className="p-4 text-oyster-deep">{row.drive}</td>
                <td className="p-4 text-oyster-deep">{row.db}</td>
                <td className="bg-merino p-4 font-semibold">{row.chain}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-6 text-sm text-oyster-deep">
        Live on Avalanche Fuji C-Chain (chain ID 43113). Contract:{" "}
        <a className="underline" href="https://testnet.snowtrace.io/address/0xb199d62194fdd16e9e5f6299adb10f2630cc2e53" target="_blank" rel="noreferrer">
          0xb199...2e53
        </a>
        . Gas is sponsored, so users never need to buy crypto.
      </p>
    </section>
  );
}

/** Ask visitors who they are and send each to the right place. */
export function RoleChooser() {
  const roles = [
    {
      icon: "user",
      title: "I am a patient",
      text: "Store your prescriptions and reports, search your history anytime, ask Sehat AI, and share with any doctor using one QR.",
      href: "/login?mode=signup",
      cta: "Create my vault",
    },
    {
      icon: "briefcase",
      title: "I am a doctor",
      text: "Scan a patient's QR to see their shared history and documents. Register as a verified doctor to add notes.",
      href: "/doctor",
      cta: "Open a patient QR",
    },
  ];
  return (
    <section id="roles" aria-labelledby="roles-title" className="mx-auto max-w-7xl scroll-mt-20 px-4 pb-8 sm:px-8">
      <h2 id="roles-title" className="sr-only">Choose how you use SehatVault</h2>
      <div className="grid gap-4 md:grid-cols-2">
        {roles.map((r) => (
          <a key={r.title} href={r.href} className="group flex flex-col gap-3 rounded-[1.5rem] border border-line bg-paper p-6 transition hover:border-cedar sm:p-8">
            <Icon name={r.icon} className="text-3xl text-oyster-deep" />
            <h3 className="font-display text-2xl font-bold">{r.title}</h3>
            <p className="leading-relaxed text-oyster-deep">{r.text}</p>
            <span className="mt-auto inline-flex items-center gap-2 pt-2 font-semibold group-hover:underline">
              {r.cta}
              <Icon name="arrow-right" />
            </span>
          </a>
        ))}
      </div>
    </section>
  );
}
