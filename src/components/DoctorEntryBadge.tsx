export default function DoctorEntryBadge({ explorer }: { explorer?: string | null }) {
  return (
    <div className="inline-flex flex-col items-start gap-1">
      <span className="badge border-moss/40 bg-moss-soft text-moss"><i className="icon-user-check" aria-hidden="true" /> Added by verified doctor</span>
      {explorer && (
        <details className="group relative text-xs">
          <summary className="cursor-pointer list-none font-bold text-cedar underline [&::-webkit-details-marker]:hidden">
            View proof
          </summary>
          <div className="absolute left-0 top-full z-20 mt-2 w-52 max-w-[90vw] rounded-xl border border-line bg-paper p-3">
            <a href={explorer} target="_blank" rel="noopener noreferrer" className="font-bold text-cedar underline">
              View registerEntry transaction
            </a>
          </div>
        </details>
      )}
    </div>
  );
}
