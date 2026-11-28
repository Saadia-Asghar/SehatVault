"use client";
import { useState } from "react";
import { Icon } from "@/components/ui";

const TABS = ["The problem", "Our solution", "Who it is for", "Why Avalanche"] as const;
type Tab = (typeof TABS)[number];

function Problem() {
  const items = [
    { icon: "doc", text: "Papers get lost in bags and drawers." },
    { icon: "screen-smartphone", text: "Reports are scattered across WhatsApp and labs." },
    { icon: "user", text: "Every new doctor starts from zero." },
  ];
  return (
    <ul className="grid gap-4 sm:grid-cols-3">
      {items.map((i) => (
        <li key={i.text} className="rounded-2xl border border-line bg-paper p-5">
          <Icon name={i.icon} className="text-2xl text-oyster-deep" />
          <p className="mt-3 font-display text-lg font-bold leading-snug">{i.text}</p>
        </li>
      ))}
    </ul>
  );
}

function Solution() {
  const rows = [
    ["A bag of papers", "One timeline on your phone"],
    ["Unreadable handwriting", "AI reads it, you confirm"],
    ["Retelling your history", "Doctor scans one QR"],
    ["No control over access", "Links expire and can be revoked"],
  ];
  return (
    <div className="overflow-hidden rounded-2xl border border-line">
      <div className="grid grid-cols-2 bg-paper text-sm font-bold">
        <p className="p-4 text-oyster-deep">Before</p>
        <p className="p-4">With SehatVault</p>
      </div>
      {rows.map(([a, b]) => (
        <div key={a} className="grid grid-cols-2 border-t border-line">
          <p className="p-4 text-oyster-deep">{a}</p>
          <p className="bg-merino p-4 font-semibold">{b}</p>
        </div>
      ))}
    </div>
  );
}

function Users() {
  const items = [
    { icon: "heart", title: "Patients", text: "Long-term care, one history." },
    { icon: "people", title: "Families", text: "Manage parents' records." },
    { icon: "user-following", title: "Elderly", text: "No dates to remember." },
    { icon: "briefcase", title: "Doctors", text: "Scan a QR, see it all." },
  ];
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((i) => (
        <li key={i.title} className="rounded-2xl border border-line bg-paper p-5">
          <Icon name={i.icon} className="text-2xl text-oyster-deep" />
          <p className="mt-3 font-display text-lg font-bold">{i.title}</p>
          <p className="text-oyster-deep">{i.text}</p>
        </li>
      ))}
    </ul>
  );
}

function Avalanche() {
  const steps = ["Connect MetaMask on Fuji", "Each paper is fingerprinted on-chain", "Every QR is a contract permission", "Doctor views are logged on-chain"];
  const rows = [
    ["Files can be edited silently", "Yes", "No, the fingerprint changes"],
    ["Access really expires", "Trust the server", "Enforced by the contract"],
    ["Proof a doctor viewed", "Private logs", "Public on-chain event"],
  ];
  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <ol className="space-y-3 lg:col-span-2">
        {steps.map((s, n) => (
          <li key={s} className="flex items-center gap-3">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-cedar text-sm font-bold">{n + 1}</span>
            <span className="font-semibold">{s}</span>
          </li>
        ))}
        <li>
          <a
            className="text-sm underline"
            href="https://testnet.snowtrace.io/address/0xb199d62194fdd16e9e5f6299adb10f2630cc2e53"
            target="_blank"
            rel="noreferrer"
          >
            View the contract on Fuji
          </a>
        </li>
      </ol>
      <div className="overflow-hidden rounded-2xl border border-line text-sm lg:col-span-3">
        <div className="grid grid-cols-3 bg-paper font-bold">
          <p className="p-3" />
          <p className="p-3 text-oyster-deep">Drive / database</p>
          <p className="p-3">SehatVault</p>
        </div>
        {rows.map(([q, a, b]) => (
          <div key={q} className="grid grid-cols-3 border-t border-line">
            <p className="p-3 font-semibold">{q}</p>
            <p className="p-3 text-oyster-deep">{a}</p>
            <p className="bg-merino p-3 font-semibold">{b}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

const PANELS: Record<Tab, () => React.ReactElement> = {
  "The problem": Problem,
  "Our solution": Solution,
  "Who it is for": Users,
  "Why Avalanche": Avalanche,
};

/** Problem, solution, audience and blockchain story in one compact tabbed section. */
export default function StoryTabs() {
  const [tab, setTab] = useState<Tab>("The problem");
  const Panel = PANELS[tab];
  return (
    <section id="about" aria-labelledby="about-title" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-16 sm:px-8 sm:py-20">
      <h2 id="about-title" className="display text-[clamp(2rem,4.5vw,3.2rem)]">Why SehatVault</h2>
      <div role="tablist" aria-label="About SehatVault" className="mt-6 flex gap-2 overflow-x-auto pb-1">
        {TABS.map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={`whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold transition ${
              tab === t ? "border-cedar bg-cedar text-merino" : "border-line hover:border-cedar"
            }`}
          >
            {t}
          </button>
        ))}
      </div>
      <div role="tabpanel" className="mt-6">
        <Panel />
      </div>
    </section>
  );
}
