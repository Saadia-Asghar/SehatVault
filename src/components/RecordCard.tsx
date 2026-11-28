"use client";
import { docLabel, formatDate, type RecordRow } from "@/lib/types";
import DoctorEntryBadge from "@/components/DoctorEntryBadge";
import { Icon } from "@/components/ui";

const DOC_ICONS: Record<string, string> = {
  prescription: "note",
  lab_report: "chemistry",
  discharge: "doc",
  consultation: "speech",
  other: "doc",
};

export default function RecordCard({ r, action }: { r: RecordRow; action?: React.ReactNode }) {
  return (
    <article className="card flex flex-col gap-3">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-sm font-bold text-oyster-deep">
            <Icon name={DOC_ICONS[r.doc_type ?? "other"] ?? "doc"} />
            {docLabel(r.doc_type)}
          </p>
          <h3 className="mt-1 font-display text-xl font-bold leading-tight">{formatDate(r.doc_date)}</h3>
          <p className="mt-0.5 text-cedar/80">{[r.doctor, r.facility].filter(Boolean).join(" · ") || "Doctor not recorded"}</p>
        </div>
        {r.tx_hash ? (
          <span className="badge shrink-0" title="Integrity anchored on Avalanche">
            <Icon name="shield-check" />
            Verified
          </span>
        ) : (
          <span className="badge shrink-0 border-kangaroo bg-sand text-cedar">Not anchored</span>
        )}
      </header>
      {r.summary && <p className="text-cedar/85">{r.summary}</p>}
      {(r.medications.length > 0 || r.lab_results.length > 0) && (
        <ul className="flex flex-wrap gap-1.5" aria-label="Medicines and results">
          {r.medications.map((m, i) => (
            <li key={`m${i}`} className="chip">
              <Icon name="pill" className="text-oyster-deep" />
              {[m.name, m.dose].filter(Boolean).join(" ")}
            </li>
          ))}
          {r.lab_results.map((l, i) => (
            <li key={`l${i}`} className="chip-data num">
              <Icon name="chemistry" />
              {l.test_name} {l.value ?? ""} {l.unit ?? ""}
            </li>
          ))}
        </ul>
      )}
      <footer className="flex flex-wrap items-center gap-2">
        {r.doctor_verified ? <DoctorEntryBadge explorer={r.explorer} /> : <span className="text-sm text-oyster-deep">Uploaded by you</span>}
      </footer>
      {action && <div>{action}</div>}
    </article>
  );
}
