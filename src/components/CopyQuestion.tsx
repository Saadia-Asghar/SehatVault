"use client";

import { useState } from "react";

export default function CopyQuestion({ question }: { question: string }) {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);

  async function copy() {
    setCopied(false);
    setFailed(false);
    try {
      await navigator.clipboard.writeText(question);
      setCopied(true);
    } catch {
      setFailed(true);
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={copy}
        aria-label={`Copy question: ${question}`}
        className="flex w-full items-center justify-between gap-3 rounded-xl border border-teal-100 bg-white p-3 text-left text-sm text-brand-ink hover:border-brand focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"
      >
        <span>{question}</span>
        <span className="shrink-0 text-xs font-semibold text-brand">{copied ? "Copied" : "Tap to copy"}</span>
      </button>
      {failed && <p role="alert" className="mt-2 text-xs text-red-700">Could not copy. Please select and copy the question.</p>}
    </div>
  );
}
