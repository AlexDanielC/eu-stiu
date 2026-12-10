import { Link } from 'react-router';

/** Legătura spre sursele de pe pagina de confidențialitate. */
const SOURCES_LINK = '/confidentialitate#surse';

/**
 * „«Eu Știu!» te pregătește, nu te certifică” (cerința autorului, 10.12.2026): discret, pe pagina principală
 * (varianta `band`) și în rezumatul unei runde de scenarii (varianta `inline`).
 */
export function PrepNote({ variant }: { variant: 'band' | 'inline' }) {
  if (variant === 'inline') {
    return (
      <p className="flex gap-3 rounded-2xl border border-navy-100 bg-white p-4 text-sm leading-relaxed text-navy-800" role="note">
        <span className="text-lg" aria-hidden="true">🎯</span>
        <span>
          Ai exersat, iar asta te ajută să reacționezi mai calm. Într-o situație reală contează însă indicațiile
          autorităților: <strong className="font-semibold text-navy-900">„Eu Știu!” te pregătește, nu te certifică.</strong>
        </span>
      </p>
    );
  }
  return (
    <aside className="mx-auto mt-10 flex max-w-6xl flex-col gap-3 px-4 sm:flex-row sm:items-center" aria-label="Despre informațiile de pe site">
      <div className="flex flex-1 items-start gap-3 rounded-2xl border border-navy-100 bg-white/70 p-4 sm:items-center">
        <span className="text-xl" aria-hidden="true">🎯</span>
        <p className="flex-1 text-sm leading-relaxed text-navy-800">
          <strong className="font-semibold text-navy-900">„Eu Știu!” te pregătește, nu te certifică.</strong>{' '}
          Lecțiile și scenariile pornesc de la informații din surse oficiale și te ajută să exersezi din timp; nu înlocuiesc
          instruirea oficială.
        </p>
        <Link to={SOURCES_LINK} className="hidden shrink-0 text-sm font-semibold text-accent-700 hover:underline sm:inline">
          De unde vin informațiile →
        </Link>
      </div>
      <Link to={SOURCES_LINK} className="text-sm font-semibold text-accent-700 hover:underline sm:hidden">
        De unde vin informațiile →
      </Link>
    </aside>
  );
}

/**
 * Pe pagina Categorii: „nu suntem experți, nu suntem un serviciu de urgență” — informativ, fără îndemnuri la acțiune
 * și fără butoane de apel (cerința autorului, 10.12.2026). Pătratul „112” e doar decorativ.
 */
export function NotExpertsCard() {
  return (
    <section aria-labelledby="informare-titlu" className="mt-12 overflow-hidden rounded-3xl border border-navy-100 bg-white shadow-sm">
      <div className="flex items-center gap-4 bg-navy-900 p-5 text-white md:p-6">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-2xl font-extrabold text-accent-400 ring-1 ring-white/15" aria-hidden="true">112</span>
        <div>
          <h2 id="informare-titlu" className="text-xl font-bold">Un proiect de informare, nu un serviciu de urgență</h2>
          <p className="text-navy-100">Nu suntem experți autorizați și nu ținem locul autorităților.</p>
        </div>
      </div>
      <ul className="grid gap-4 p-5 sm:grid-cols-3 md:p-6">
        {[
          ['📚', 'Din surse oficiale', 'Lecțiile și scenariile pornesc de la informațiile publicate de instituții precum Fii Pregătit (DSU), IGSU sau Poliția Română.'],
          ['🎯', 'Pentru pregătire', 'Te ajută să te informezi și să exersezi din timp. Nu îți dau o calificare și nu înlocuiesc cursurile sau exercițiile oficiale.'],
          ['🏛️', 'În realitate', 'Într-o situație reală contează indicațiile autorităților și ale dispecerilor 112, nu cele de pe un site.'],
        ].map(([icon, title, text]) => (
          <li key={title} className="flex gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-navy-50 text-lg" aria-hidden="true">{icon}</span>
            <span>
              <span className="block font-semibold text-navy-900">{title}</span>
              <span className="text-sm leading-relaxed text-navy-700">{text}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="border-t border-navy-100 px-5 py-4 text-sm md:px-6">
        <Link to={SOURCES_LINK} className="font-semibold text-accent-700 hover:underline">Află de unde vin informațiile →</Link>
      </p>
    </section>
  );
}
