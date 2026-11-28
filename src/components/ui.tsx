import type { ReactNode } from "react";

/** A Simple Line Icons glyph. Decorative by default; pass `label` when the icon stands alone. */
export function Icon({ name, label, className = "" }: { name: string; label?: string; className?: string }) {
  return label ? (
    <i className={`icon-${name} ${className}`} role="img" aria-label={label} />
  ) : (
    <i className={`icon-${name} ${className}`} aria-hidden="true" />
  );
}

/** The SehatVault mark: two nested record outlines, like a sleeve holding a page. */
export function LogoMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <rect x="3" y="7" width="26" height="18" rx="9" />
      <rect x="9" y="11" width="14" height="10" rx="5" />
      <path d="M16 14v4M14 16h4" />
    </svg>
  );
}

export function Wordmark({ className = "", compact = false }: { className?: string; compact?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2 text-cedar ${className}`}>
      <LogoMark className={compact ? "h-6 w-6 sm:h-7 sm:w-7" : "h-7 w-7"} />
      <span className={`font-display leading-none tracking-tight ${compact ? "text-lg sm:text-xl" : "text-xl"}`}>
        <span className="font-bold">Sehat</span>
        <span className="font-light">Vault</span>
      </span>
    </span>
  );
}

type Bar = { label: string; value: number };

/**
 * Small bar chart for a value over time. Bars are drawn in the data colour and the latest one is
 * solid; earlier ones are lighter. The values are also given as text for screen readers.
 */
export function MiniBars({ bars, unit, className = "" }: { bars: Bar[]; unit: string; className?: string }) {
  const max = Math.max(...bars.map((b) => b.value));
  const summary = bars.map((b) => `${b.label}: ${b.value} ${unit}`).join(", ");
  return (
    <figure className={className}>
      <div className="flex h-14 items-end gap-2" aria-hidden="true">
        {bars.map((b, i) => (
          <div key={b.label} className="flex h-full flex-1 flex-col justify-end">
            <span
              className={`sv-bar block w-full rounded-t-[4px] ${i === bars.length - 1 ? "bg-data" : "bg-data/45"}`}
              style={{ height: `${Math.max(18, (b.value / max) * 100)}%`, animationDelay: `${120 + i * 70}ms` }}
            />
          </div>
        ))}
      </div>
      <div className="mt-1 flex gap-2 text-[0.7rem] text-oyster-deep" aria-hidden="true">
        {bars.map((b) => (
          <span key={b.label} className="num flex-1 text-center">{b.label}</span>
        ))}
      </div>
      <figcaption className="sr-only">{summary}</figcaption>
    </figure>
  );
}

/** Stat card in the reference pin's anatomy: icon and label, value with unit, then a small chart or note. */
export function Stat({
  icon,
  label,
  value,
  unit,
  children,
  className = "",
}: {
  icon: string;
  label: string;
  value: ReactNode;
  unit?: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div className={`stat ${className}`}>
      <p className="flex items-center gap-2 text-sm font-bold text-cedar">
        <Icon name={icon} className="text-data-ink" />
        {label}
      </p>
      <p className="flex items-baseline gap-1.5">
        <span className="stat-value">{value}</span>
        {unit && <span className="stat-unit">{unit}</span>}
      </p>
      {children}
    </div>
  );
}
