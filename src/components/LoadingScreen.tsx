import { LogoMark } from './Logo';

/** Cât timp se verifică sesiunea și se încarcă datele contului (de obicei sub o secundă). */
export function LoadingScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-navy-900" role="status" aria-live="polite">
      <div className="flex animate-appear-late flex-col items-center gap-4 text-navy-100">
        <LogoMark className="h-14 w-14 motion-safe:animate-urgent" />
        <p className="text-sm font-medium">Se încarcă…</p>
      </div>
    </div>
  );
}
