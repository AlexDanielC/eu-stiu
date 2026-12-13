import { useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { DataDeletionRequest } from '../components/DataDeletionRequest';
import { useScrollToHash } from '../hooks/useScrollToHash';

/** Data ultimei actualizări a textului (se schimbă la orice modificare a paginii). */
const UPDATED = '14 decembrie 2026';

type Mode = 'guest' | 'account' | 'google';

interface DataItem { icon: string; what: string; where: string }

/** „Ce date am eu pe «Eu Știu!»?” — lista se schimbă după cum folosești site-ul. */
const DATA: Record<Mode, DataItem[]> = {
  guest: [
    { icon: '📚', what: 'Lecțiile terminate, răspunsurile la scenarii, insignele', where: 'Doar în browserul tău. Nu ajung la noi.' },
    { icon: '🎒', what: 'Planul de test (dacă îl începi)', where: 'Doar în browserul tău. Nu ajunge la noi.' },
  ],
  account: [
    { icon: '✉️', what: 'Adresa de email', where: 'În cont: cu ea intri și primești linkul „Am uitat parola”.' },
    { icon: '👤', what: 'Numele (poate fi doar prenumele)', where: 'În cont: îl folosim ca să te salutăm.' },
    { icon: '🔑', what: 'Parola', where: 'Nu o păstrăm ca atare: serverul ține doar o „amprentă” din care parola nu se poate reface.' },
    { icon: '📚', what: 'Progresul: lecții, scenarii, runde, insigne', where: 'În cont, ca să le ai pe orice dispozitiv.' },
    { icon: '🎒', what: 'Planul meu: contacte, adrese, puncte de întâlnire, rucsacul', where: 'În cont, doar dacă îl completezi. Sunt date confidențiale.' },
  ],
  google: [
    { icon: '🔵', what: 'De la Google primim doar numele și adresa de email', where: 'Nu avem acces la Gmail, la contacte, la poze sau la parola contului Google.' },
    { icon: '📚', what: 'Progresul: lecții, scenarii, runde, insigne', where: 'În cont, ca să le ai pe orice dispozitiv.' },
    { icon: '🎒', what: 'Planul meu: contacte, adrese, puncte de întâlnire, rucsacul', where: 'În cont, doar dacă îl completezi. Sunt date confidențiale.' },
  ],
};

const MODES: { id: Mode; label: string }[] = [
  { id: 'guest', label: 'Fără cont' },
  { id: 'account', label: 'Cont cu email' },
  { id: 'google', label: 'Cont cu Google' },
];

interface Question { icon: string; question: string; answer: ReactNode }

const QUESTIONS: Question[] = [
  { icon: '📍', question: 'Unde sunt păstrate datele contului?',
    answer: <>Într-o bază de date online (serviciul Supabase), pe servere din <strong>Uniunea Europeană</strong>. De aceea îți găsești progresul și planul pe orice telefon sau calculator pe care intri în cont.</> },
  { icon: '👀', question: 'Cine le poate vedea?',
    answer: <>Doar tu, după ce intri în cont. Baza de date verifică la fiecare cerere că datele sunt ale tale și refuză pe oricine altcineva: alți utilizatori, vizitatori, chiar și editorii de conținut ai site-ului. Ca la orice site, persoana care administrează tehnic baza de date are acces la ea; nu folosim datele în alt scop și nu le dăm nimănui.</> },
  { icon: '🔒', question: 'Sunt protejate?',
    answer: <>Tot ce trimiți circulă criptat (lacătul din bara browserului), iar pe server datele sunt păstrate criptat. Nicio protecție nu e perfectă, de aceea îți cerem cât mai puține date: la Planul meu nu ai nevoie de nume de familie, iar la un contact doar telefonul e obligatoriu.</> },
  { icon: '🚫', question: 'Folosiți datele pentru reclame sau le vindeți?',
    answer: <>Nu. „Eu Știu!” nu are reclame, nu urmărește ce faci pe alte site-uri, nu face profiluri și nu vinde și nu dă datele nimănui. Nu folosim nici servicii de statistici despre vizitatori.</> },
  { icon: '🧩', question: 'Ce alte servicii vă ajută să funcționeze site-ul?',
    answer: (
      <ul className="list-disc space-y-1 pl-5">
        <li><strong>GitHub Pages</strong> găzduiește paginile site-ului. Ca orice gazdă de site-uri, primește date tehnice despre vizită (de exemplu, adresa IP).</li>
        <li><strong>Supabase</strong> păstrează conturile și datele lor, în Uniunea Europeană.</li>
        <li><strong>OpenStreetMap</strong> afișează harta de la Planul meu. Dacă folosești butonul „Găsește adresa pe hartă”, adresa scrisă e trimisă la OpenStreetMap, ca s-o caute.</li>
        <li><strong>Google</strong>, doar dacă alegi „Continuă cu Google”.</li>
        <li><strong>Brevo</strong> trimite emailul cu linkul „Am uitat parola”; pentru asta primește adresa ta de email.</li>
      </ul>
    ) },
  { icon: '🍪', question: 'Folosiți cookie-uri?',
    answer: <>Nu folosim cookie-uri de reclamă sau de urmărire. Site-ul păstrează în browser doar ce îi trebuie ca să meargă: faptul că ești în cont, progresul și planul de test (fără cont) și câteva preferințe. Fonturile și imaginile site-ului vin de la noi, nu de la alte servicii.</> },
  { icon: '⏳', question: 'Cât timp le păstrați?',
    answer: <>Cât timp ai cont. Când îl ștergi, se șterg imediat și definitiv contul, progresul, insignele și planul. Datele de test (fără cont) rămân în browser până le ștergi tu (de exemplu, ștergând istoricul și datele browserului). Serverele păstrează pentru scurt timp jurnale tehnice (de exemplu, autentificările), pentru securitate.</> },
  { icon: '✋', question: 'Ce drepturi am?',
    answer: <>Să vezi datele tale (sunt toate în <Link to="/cont" className="font-semibold text-accent-700 hover:underline">Contul meu</Link>, <Link to="/progres" className="font-semibold text-accent-700 hover:underline">Progresul meu</Link> și <Link to="/plan" className="font-semibold text-accent-700 hover:underline">Planul meu</Link>), să le modifici și să le ștergi oricând: planul cu „Șterge tot planul”, iar totul odată cu „Șterge contul și toate datele”, jos în Contul meu. Nu mai poți intra în cont? Folosește „Cere ștergerea datelor”, la <a href="#stergere" className="font-semibold text-accent-700 hover:underline">finalul paginii</a>.</> },
  { icon: '🎓', question: 'Cine face „Eu Știu!”?',
    answer: <>E un proiect educațional, realizat la Universitatea de Vest din Timișoara. Nu e un serviciu oficial de urgență: în caz de urgență sună la <strong>112</strong>.</> },
];

/** Sursele citate în lecții (vezi „Surse” la finalul fiecărei lecții). */
const SOURCES: { name: string; url: string; what: string }[] = [
  { name: 'Fii Pregătit (DSU)', url: 'https://fiipregatit.ro/', what: 'cutremur, incendiu, rucsacul de urgență, planul familiei' },
  { name: 'IGSU — Inspectoratul General pentru Situații de Urgență', url: 'https://www.igsu.ro/', what: 'prevenirea incendiilor, stingătorul' },
  { name: 'Poliția Română', url: 'https://www.politiaromana.ro/', what: 'accidente rutiere, conflicte, înșelătorii' },
  { name: 'Crucea Roșie Română', url: 'https://crucearosie.ro/', what: 'primul ajutor, sprijin pentru cei aflați în dificultate' },
  { name: 'DNSC — Directoratul Național de Securitate Cibernetică', url: 'https://www.dnsc.ro/', what: 'mesaje false, siguranța online' },
];

/** Ce faci într-o urgență reală (pașii generali de la 112, spuși simplu). */
const EMERGENCY_STEPS: { icon: string; text: ReactNode }[] = [
  { icon: '🛡️', text: <><strong>Pune-te întâi pe tine în siguranță.</strong> Nu intra într-un loc în care ai putea deveni și tu o victimă (foc, fum, gaz, trafic).</> },
  { icon: '📞', text: <><strong>Sună la 112</strong> dacă e în pericol o viață, sănătatea cuiva sau o locuință. Apelul e gratuit, din orice rețea, chiar și fără credit.</> },
  { icon: '🗣️', text: <><strong>Spune calm:</strong> ce s-a întâmplat, unde (adresa exactă sau repere), câte persoane sunt afectate. Răspunde la întrebări și nu închide tu primul.</> },
  { icon: '👂', text: <><strong>Urmează indicațiile</strong> dispecerului, ale pompierilor, polițiștilor și medicilor, și mesajele RO-ALERT de pe telefon.</> },
  { icon: '🤟', text: <>Persoanele cu deficiențe de auz sau de vorbire pot cere ajutor prin <strong>SMS la 113</strong>.</> },
];

/** Pagina de confidențialitate (decizia 27): pe înțelesul oricui, cu limitele spuse cinstit. */
export function PrivacyPage() {
  const [mode, setMode] = useState<Mode>('account');
  useScrollToHash(); // „De unde vin informațiile →” (#surse) de pe alte pagini

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <header className="relative overflow-hidden rounded-3xl bg-navy-900 p-6 text-white md:p-10">
        <span className="pointer-events-none absolute -right-6 -top-6 text-[9rem] leading-none opacity-10 motion-safe:animate-float" aria-hidden="true">🔒</span>
        <p className="text-sm font-semibold uppercase tracking-wide text-accent-400">Confidențialitate</p>
        <h1 className="mt-1 text-3xl font-bold md:text-4xl">Datele tale, pe înțelesul tuturor</h1>
        <p className="mt-3 max-w-2xl text-navy-100">
          Ce date păstrăm, unde, cine le vede și cum le ștergi, de unde vin informațiile și ce faci într-o urgență reală. Fără limbaj juridic. Actualizat la {UPDATED}.
        </p>
      </header>

      <ul className="mt-8 grid gap-4 sm:grid-cols-3">
        {[
          ['🙅', 'Fără reclame', 'Și fără urmărire pe alte site-uri.'],
          ['🤐', 'Nu dăm datele nimănui', 'Nu le vindem și nu le folosim în alt scop.'],
          ['🗑️', 'Ștergi tot, oricând', 'Contul și toate datele, definitiv.'],
        ].map(([icon, title, text], index) => (
          <li key={title} style={{ animationDelay: `${index * 90}ms` }}
            className="rounded-3xl border border-navy-100 bg-white p-5 shadow-sm motion-safe:animate-rise">
            <span className="text-3xl" aria-hidden="true">{icon}</span>
            <p className="mt-2 font-bold text-navy-900">{title}</p>
            <p className="text-sm text-navy-700">{text}</p>
          </li>
        ))}
      </ul>

      <section aria-labelledby="ce-date-titlu" className="mt-10 rounded-3xl border border-navy-100 bg-white p-5 shadow-sm md:p-6">
        <h2 id="ce-date-titlu" className="text-xl font-bold text-navy-900">Ce date am eu pe „Eu Știu!”?</h2>
        <p className="mt-1 text-sm text-navy-700">Alege cum folosești site-ul:</p>
        <div role="tablist" aria-label="Cum folosești site-ul" className="mt-3 inline-flex flex-wrap gap-1 rounded-2xl bg-navy-50 p-1">
          {MODES.map((item) => (
            <button key={item.id} type="button" role="tab" aria-selected={mode === item.id} aria-controls="ce-date-lista"
              onClick={() => setMode(item.id)}
              className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${mode === item.id ? 'bg-white text-navy-900 shadow-sm' : 'text-navy-700 hover:text-navy-900'}`}>
              {item.label}
            </button>
          ))}
        </div>
        <div id="ce-date-lista" role="tabpanel" aria-label={MODES.find((item) => item.id === mode)?.label}>
        <ul key={mode} className="mt-4 grid gap-3 sm:grid-cols-2">
          {DATA[mode].map((item, index) => (
            <li key={item.what} style={{ animationDelay: `${index * 60}ms` }}
              className="flex gap-3 rounded-2xl bg-navy-50 p-4 motion-safe:animate-pop">
              <span className="text-2xl" aria-hidden="true">{item.icon}</span>
              <span>
                <span className="block font-semibold text-navy-900">{item.what}</span>
                <span className="block text-sm text-navy-700">{item.where}</span>
              </span>
            </li>
          ))}
        </ul>
        </div>
        {mode === 'guest' && (
          <p className="mt-4 text-sm text-navy-700">
            Dacă îți faci cont, ce ai făcut fără cont se mută automat în cont.
          </p>
        )}
      </section>

      <section aria-labelledby="intrebari-titlu" className="mt-10">
        <h2 id="intrebari-titlu" className="text-xl font-bold text-navy-900">Întrebări și răspunsuri</h2>
        <div className="mt-4 space-y-3">
          {QUESTIONS.map((item) => (
            <details key={item.question} className="group rounded-2xl border border-navy-100 bg-white shadow-sm open:border-accent-400">
              <summary className="flex cursor-pointer list-none items-center gap-3 p-4 font-semibold text-navy-900 [&::-webkit-details-marker]:hidden">
                <span className="text-2xl" aria-hidden="true">{item.icon}</span>
                <span className="flex-1">{item.question}</span>
                <span className="text-navy-500 transition-transform group-open:rotate-45" aria-hidden="true">＋</span>
              </summary>
              <div className="px-4 pb-4 pl-14 text-navy-800 motion-safe:group-open:animate-rise">{item.answer}</div>
            </details>
          ))}
        </div>
      </section>

      <section id="surse" aria-labelledby="surse-titlu" className="mt-10 scroll-mt-24 rounded-3xl border border-navy-100 bg-white p-5 shadow-sm md:p-6">
        <h2 id="surse-titlu" className="text-xl font-bold text-navy-900"><span aria-hidden="true">📚 </span>De unde vin informațiile</h2>
        <p className="mt-2 text-navy-800">
          Lecțiile și scenariile pornesc de la informațiile publicate de instituțiile și organizațiile de mai jos. Fiecare
          lecție are, la final, lista surselor ei.
        </p>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {SOURCES.map((source) => (
            <li key={source.url} className="rounded-2xl bg-navy-50 p-4">
              <a href={source.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-accent-700 hover:underline">
                {source.name} <span aria-hidden="true">↗</span>
              </a>
              <span className="mt-0.5 block text-sm text-navy-700">{source.what}</span>
            </li>
          ))}
        </ul>
        <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-navy-900">
          <p className="font-semibold"><span aria-hidden="true">🎯 </span>„Eu Știu!” te pregătește, nu te certifică.</p>
          <p className="mt-1 text-sm leading-relaxed">
            Scenariile sunt inspirate din viața reală și te ajută să exersezi din timp ce ai face, ca într-o situație reală
            să reacționezi mai repede și mai calm. Ele <strong>nu înlocuiesc instruirea oficială</strong>: cursurile de prim
            ajutor, exercițiile de evacuare sau indicațiile autorităților. Dacă vrei să înveți mai mult, un curs de prim
            ajutor (de exemplu, la Crucea Roșie) e un pas foarte bun.
          </p>
        </div>
      </section>

      <section id="urgenta" aria-labelledby="urgenta-titlu" className="mt-10 scroll-mt-24 overflow-hidden rounded-3xl border-2 border-rose-200 bg-white shadow-sm">
        <div className="flex items-center gap-4 bg-rose-700 p-5 text-white md:p-6">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white text-2xl font-extrabold text-rose-700 motion-safe:animate-pulse-ring" aria-hidden="true">112</span>
          <div>
            <h2 id="urgenta-titlu" className="text-xl font-bold">În caz de urgență reală</h2>
            <p className="text-white">Nu căuta răspunsul pe site: acționează și cere ajutor.</p>
          </div>
        </div>
        <ol className="space-y-3 p-5 md:p-6">
          {EMERGENCY_STEPS.map((step, index) => (
            <li key={index} className="flex gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-rose-50 text-lg" aria-hidden="true">{step.icon}</span>
              <span className="pt-1.5 text-navy-900">{step.text}</span>
            </li>
          ))}
        </ol>
        <p className="border-t border-rose-100 px-5 py-4 text-sm text-navy-700 md:px-6">
          Informații oficiale despre situațiile de urgență găsești pe{' '}
          <a href="https://fiipregatit.ro/" target="_blank" rel="noopener noreferrer" className="font-semibold text-accent-700 hover:underline">fiipregatit.ro</a>.
        </p>
      </section>

      <p className="mt-10 rounded-2xl bg-accent-50 p-4 text-sm text-navy-900">
        <span aria-hidden="true">📄 </span>Dacă schimbăm ceva la felul în care folosim datele, actualizăm pagina asta și data de sus.
      </p>

      <DataDeletionRequest />
    </div>
  );
}
