import { Link } from 'react-router';
import { PrepNote } from '../components/PrepNote';
import { CategoryGrid } from '../components/CategoryGrid';
import { HeroIllustration } from '../components/hero/HeroIllustration';

const features = [
  { icon: '🎯', title: 'Scenarii din viața reală', text: 'Te pui în situație și alegi ce faci, în loc să citești varianta ideală.' },
  { icon: '⏱️', title: 'Contra cronometru', text: 'Exersezi decizii sub presiune — ezitarea are și ea o consecință.' },
  { icon: '💡', title: 'Consecințe și explicații', text: 'Vezi imediat ce s-ar fi întâmplat după fiecare alegere și de ce.' },
  { icon: '🏛️', title: 'Surse oficiale', text: 'Bazat pe ghidurile Fii Pregătit (DSU), IGSU și ale altor instituții.' },
];

export function HomePage() {
  return (
    <>
      <section className="relative overflow-hidden bg-navy-900 text-white">
        {/* fundal discret: un model de puncte + o lumină caldă în colț */}
        <div
          className="pointer-events-none absolute inset-0 opacity-60"
          style={{ backgroundImage: 'radial-gradient(rgba(214, 226, 240, 0.09) 1px, transparent 1px)', backgroundSize: '22px 22px' }}
          aria-hidden="true"
        />
        <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-accent-500/10 blur-3xl" aria-hidden="true" />

        <div className="relative mx-auto grid max-w-6xl gap-12 px-4 py-14 md:grid-cols-[1.25fr_1fr] md:items-center md:py-20">
          <div>
            <p className="inline-flex rounded-full bg-navy-800 px-3 py-1 text-sm font-medium text-accent-400">
              Gratuit · În limba română
            </p>
            <h1 className="mt-4 text-4xl font-extrabold leading-tight tracking-tight md:text-5xl">
              Știi ce să faci când <span className="text-accent-400">contează</span>?
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-navy-100">
              Ghidurile îți spun ce să faci. <strong className="font-semibold text-white">„Eu Știu!” te pregătește să reacționezi:</strong>{' '}
              treci prin scenarii inspirate din viața reală, alegi ce ai face și vezi imediat consecințele —
              incendii, cutremure, înșelătorii online, accidente rutiere și nu numai.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/categorii" className="rounded-xl bg-accent-500 px-6 py-3 font-semibold text-navy-950 shadow hover:bg-accent-400">
                Începe să exersezi
              </Link>
              <a
                href="https://fiipregatit.ro/"
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-xl border border-navy-500 px-6 py-3 font-semibold text-white hover:bg-navy-800"
              >
                Fii Pregătit (DSU) ↗
              </a>
            </div>
          </div>

          <div>
            <HeroIllustration />
            <Emergency112 />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14" aria-labelledby="categorii-titlu">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="categorii-titlu" className="text-3xl font-bold text-navy-900">Categorii</h2>
            <p className="mt-2 text-navy-700">Alege un domeniu și începe să exersezi.</p>
          </div>
        </div>
        <div className="mt-8">
          <CategoryGrid />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-14" aria-labelledby="plan-titlu">
        <Link to="/plan" className="group relative flex flex-col gap-5 overflow-hidden rounded-3xl bg-navy-900 p-6 text-white shadow-lg transition hover:-translate-y-0.5 hover:shadow-xl sm:flex-row sm:items-center sm:p-8">
          <span aria-hidden="true" className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full bg-accent-500/25 blur-3xl" />
          <span className="flex gap-2 text-4xl sm:text-5xl" aria-hidden="true">
            {['📞', '📍', '🎒', '🏠'].map((icon, i) => (
              <span key={icon} className="motion-safe:animate-float" style={{ animationDelay: `${i * 0.4}s` }}>{icon}</span>
            ))}
          </span>
          <span className="relative flex-1">
            <span className="block text-sm font-bold uppercase tracking-wide text-accent-400">Nou · Planul meu</span>
            <span id="plan-titlu" className="mt-1 block text-2xl font-extrabold sm:text-3xl">Fă-ți planul de urgență în 4 pași</span>
            <span className="mt-1 block text-navy-100">Pe cine suni, unde vă întâlniți, ce e în rucsac și unde sunt robinetele. Cu card de portofel și memento pentru ce expiră.</span>
          </span>
          <span className="relative self-start rounded-2xl bg-accent-500 px-5 py-3 font-bold text-navy-950 group-hover:bg-accent-400 sm:self-center">Încearcă acum →</span>
        </Link>
      </section>

      <section className="mx-auto max-w-6xl px-4" aria-labelledby="cum-titlu">
        <h2 id="cum-titlu" className="text-3xl font-bold text-navy-900">Cum funcționează</h2>
        <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((feature) => (
            <li key={feature.title} className="rounded-2xl bg-white p-6 shadow-sm">
              <span className="text-2xl" aria-hidden="true">{feature.icon}</span>
              <h3 className="mt-3 font-bold text-navy-900">{feature.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-navy-700">{feature.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <PrepNote variant="band" />
    </>
  );
}

/** „În caz de urgență: 112” — card mic sub ilustrație. */
function Emergency112() {
  return (
    <div className="mx-auto mt-8 flex max-w-md items-center gap-4 rounded-2xl border border-navy-700 bg-navy-800/70 p-4 backdrop-blur-sm">
      <span className="text-4xl font-extrabold leading-none text-accent-400">112</span>
      <p className="text-sm leading-snug text-navy-100">
        <span className="block text-xs font-semibold uppercase tracking-wide text-navy-300">În caz de urgență</span>
        Platforma completează resursele oficiale, nu le înlocuiește. Pentru dezastre majore, urmează instrucțiunile autorităților.
      </p>
    </div>
  );
}
