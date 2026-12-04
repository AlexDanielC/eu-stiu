import { useState } from 'react';

interface Answer { icon: string; question: string; answer: string }

/** Pentru cine are cont: planul stă online, în cont. Explicat pe înțelesul oricui (decizia 27). */
const ACCOUNT: Answer[] = [
  { icon: '📍', question: 'Unde e păstrat planul meu?',
    answer: 'Într-o bază de date online, pe un server din Uniunea Europeană (în Irlanda). De aceea îl găsești pe orice telefon sau calculator pe care intri în cont.' },
  { icon: '👤', question: 'Cine îl poate vedea?',
    answer: 'Doar tu, după ce intri în cont. Alți utilizatori și vizitatorii site-ului nu îl pot deschide: baza de date verifică la fiecare cerere că planul e al tău și refuză pe oricine altcineva.' },
  { icon: '🔒', question: 'Pot fi „furate” datele pe drum?',
    answer: 'Tot ce trimiți circulă criptat, adică transformat într-un cod pe care doar serverul îl poate citi. E același tip de protecție ca la internet banking: lacătul din bara browserului.' },
  { icon: '🛠️', question: 'Le poate vedea cineva care lucrează la platformă?',
    answer: 'Ca la orice site, administratorul bazei de date are acces tehnic la ea. Platforma nu folosește datele din plan în alt scop și nu le dă nimănui. O protecție suplimentară (planul criptat chiar pe telefonul tău) e în lucru.' },
  { icon: '✏️', question: 'Ce date trebuie să scriu?',
    answer: 'Cât mai puține. Nu ai nevoie de nume de familie: poți scrie „Mama” sau „Vecina de la 3”. La un contact, doar numărul de telefon e obligatoriu. Restul e opțional.' },
  { icon: '🗑️', question: 'Pot să-l șterg?',
    answer: 'Oricând, definitiv: cu „Șterge tot planul” (jos pe pagină) sau ștergând contul, din „Contul meu”.' },
];

/** Fără cont: planul de test stă doar în browser. */
const GUEST: Answer[] = [
  { icon: '📱', question: 'Unde e păstrat planul de test?',
    answer: 'Doar în browserul de pe acest dispozitiv. Nu ajunge la noi și nici pe internet.' },
  { icon: '⚠️', question: 'Îl pot pierde?',
    answer: 'Da: dacă ștergi istoricul și datele browserului, dacă folosești o fereastră privată sau dacă schimbi telefonul. Nici nu îl vei găsi pe alt dispozitiv.' },
  { icon: '☁️', question: 'Cum îl păstrez?',
    answer: 'Creează un cont gratuit: planul început se mută automat în cont și îl ai pe orice dispozitiv, doar pentru tine.' },
];

const SHARED: Answer[] = [
  { icon: '🗺️', question: 'Și harta?',
    answer: 'Mutarea marcajului pe hartă nu trimite nimic. Butonul opțional „Găsește adresa pe hartă” trimite adresa scrisă la OpenStreetMap (serviciul de hărți), ca s-o caute.' },
  { icon: '📄', question: 'Un sfat',
    answer: 'Ține planul și pe hârtie (cardul de portofel sau planul printat), pentru când telefonul e descărcat sau nu ai semnal.' },
];

/** Transparență despre date (decizia 27): unde stau, cine le vede, limitele spuse cinstit. */
export function PrivacyNote({ mode }: { mode: 'guest' | 'account' }) {
  const [open, setOpen] = useState(false);
  const answers = [...(mode === 'account' ? ACCOUNT : GUEST), ...SHARED];

  return (
    <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-medium">
          <span aria-hidden="true">🔒 </span>
          {mode === 'account'
            ? 'Planul tău e păstrat în siguranță, în contul tău. Doar tu îl poți vedea.'
            : 'Planul de test stă doar în acest browser. Nu îl trimitem nicăieri.'}
        </p>
        <button type="button" onClick={() => setOpen((value) => !value)} aria-expanded={open}
          className="rounded-lg px-2 py-1 font-semibold text-emerald-800 underline-offset-2 hover:underline">
          {open ? 'Ascunde' : 'Cum îmi sunt protejate datele?'}
        </button>
      </div>
      {open && (
        <dl className="mt-4 grid gap-3 sm:grid-cols-2 motion-safe:animate-rise">
          {answers.map((item) => (
            <div key={item.question} className="flex gap-3 rounded-xl bg-white/70 p-3">
              <span className="text-xl" aria-hidden="true">{item.icon}</span>
              <div>
                <dt className="font-bold text-emerald-950">{item.question}</dt>
                <dd className="mt-0.5 leading-relaxed text-emerald-900">{item.answer}</dd>
              </div>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
