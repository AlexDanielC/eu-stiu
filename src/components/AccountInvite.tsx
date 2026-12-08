import { Link } from 'react-router-dom';

/** Invitație de creare a contului, pentru cine exersează fără cont. */
export function AccountInvite({ compact = false }: { compact?: boolean }) {
  return (
    <section
      className={`flex flex-col gap-3 rounded-2xl border border-navy-100 bg-navy-50 p-4 sm:flex-row sm:items-center sm:justify-between ${compact ? '' : 'sm:p-5'}`}
      aria-label="Salvează-ți rezultatele"
    >
      <p className="text-sm text-navy-800">
        <span aria-hidden="true">💾 </span>
        <strong className="font-semibold text-navy-900">Exersezi fără cont.</strong> Rezultatele se păstrează doar temporar, în acest browser.
        Creează un cont gratuit ca să le păstrezi și să le ai pe orice dispozitiv: tot ce ai făcut se mută automat în cont.
      </p>
      <div className="flex shrink-0 gap-2">
        <Link to="/inregistrare" className="rounded-xl bg-accent-700 px-4 py-2 text-sm font-semibold text-white hover:bg-accent-600">
          Creează cont
        </Link>
        <Link to="/autentificare" className="rounded-xl border border-navy-200 bg-white px-4 py-2 text-sm font-semibold text-navy-800 hover:bg-navy-50">
          Am cont
        </Link>
      </div>
    </section>
  );
}
