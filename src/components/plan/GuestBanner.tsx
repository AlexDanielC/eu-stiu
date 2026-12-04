import { Link } from 'react-router-dom';

/** Varianta de test (decizia 28): totul merge, dar planul se păstrează doar cu un cont. */
export function GuestBanner() {
  return (
    <section aria-label="Planul de test" className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-accent-500 to-accent-600 p-5 text-navy-950 shadow-sm sm:p-6">
      <span aria-hidden="true" className="pointer-events-none absolute bottom-3 right-6 hidden text-7xl opacity-90 drop-shadow-lg motion-safe:animate-float sm:block">🎒</span>
      <p className="text-xs font-bold uppercase tracking-wide">Mod de test</p>
      <p className="mt-1 max-w-xl text-lg font-bold leading-snug">
        Încearcă liber! Planul tău e salvat doar temporar, în acest browser.
      </p>
      <p className="mt-1 max-w-xl text-sm font-medium">
        Creează un cont gratuit ca să-l păstrezi și să-l ai pe orice dispozitiv. Tot ce completezi acum se mută automat în cont.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link to="/inregistrare" className="rounded-xl bg-navy-900 px-4 py-2 text-sm font-semibold text-white hover:bg-navy-800">
          Creează cont gratuit
        </Link>
        <Link to="/autentificare" state={{ from: '/plan' }} className="rounded-xl bg-white/80 px-4 py-2 text-sm font-semibold text-navy-900 hover:bg-white">
          Am cont
        </Link>
      </div>
    </section>
  );
}
