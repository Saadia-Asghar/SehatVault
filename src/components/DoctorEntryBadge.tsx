export default function DoctorEntryBadge({ explorer }: { explorer?: string | null }) {
  return (
    <div className="inline-flex flex-col items-start gap-1">
      <span className="badge bg-emerald-50 text-emerald-800">✅ Added by verified doctor</span>
      {explorer && (
        <details className="group relative text-xs">
          <summary className="cursor-pointer list-none font-medium text-brand underline [&::-webkit-details-marker]:hidden">
            View proof
          </summary>
          <div className="absolute left-0 top-full z-20 mt-2 w-52 max-w-[90vw] rounded-xl border border-teal-100 bg-white p-3 shadow-lg">
            <a href={explorer} target="_blank" rel="noopener noreferrer" className="font-medium text-brand underline">
              View registerEntry transaction ↗
            </a>
          </div>
        </details>
      )}
    </div>
  );
}
