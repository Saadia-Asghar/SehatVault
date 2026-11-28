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
        className="flex min-h-12 w-full items-center justify-between gap-3 rounded-xl border border-line bg-merino px-4 py-3 text-left text-cedar transition-colors hover:border-rifle"
      >
        <span>{question}</span>
        <span className={`flex shrink-0 items-center gap-1 text-sm font-bold ${copied ? "text-moss" : "text-oyster-deep"}`}><i className={copied ? "icon-check" : "icon-docs"} aria-hidden="true" />{copied ? "Copied" : "Tap to copy"}</span>
      </button>
      {failed && <p role="alert" className="mt-2 text-sm text-brick">Could not copy. Please select and copy the question.</p>}
    </div>
  );
}
