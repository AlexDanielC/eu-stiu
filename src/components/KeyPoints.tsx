export function KeyPoints({ points }: { points: string[] }) {
  if (points.length === 0) return null;

  return (
    <section className="rounded-2xl border-l-4 border-accent-500 bg-navy-50 p-5" aria-label="Reține">
      <h3 className="flex items-center gap-2 text-base font-bold text-navy-900">
        <span aria-hidden="true">📌</span> Reține
      </h3>
      <ul className="mt-3 space-y-2">
        {points.map((point) => (
          <li key={point} className="flex gap-2 text-navy-800">
            <span className="mt-1 text-accent-600" aria-hidden="true">✔</span>
            <span>{point}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
