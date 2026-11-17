export const DISCLAIMER_TEXT =
  'Informațiile au scop educativ și nu înlocuiesc instruirea oficială. În caz de urgență sunați la 112.';

export function Disclaimer() {
  return (
    <aside className="flex gap-3 rounded-2xl border border-accent-100 bg-accent-50 p-4 text-navy-900" role="note">
      <span className="text-xl" aria-hidden="true">⚠️</span>
      <p className="text-sm leading-relaxed">
        <strong className="font-semibold">Important: </strong>
        {DISCLAIMER_TEXT}
      </p>
    </aside>
  );
}
