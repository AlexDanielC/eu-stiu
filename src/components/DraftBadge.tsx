/** Etichetă pentru conținut provizoriu, scris doar pentru testarea platformei. */
export function DraftBadge({ text = 'Scenariu de test — de verificat de autor' }: { text?: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-dashed border-amber-400 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
      <span aria-hidden="true">🧪</span> {text}
    </span>
  );
}
