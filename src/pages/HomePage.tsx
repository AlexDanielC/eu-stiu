import { Link } from 'react-router-dom';
import { CategoryGrid } from '../components/CategoryGrid';

const features = [
  { icon: '🎯', title: 'Scenarii din viața reală', text: 'Te pui în situație și alegi ce faci, în loc să citești varianta ideală.' },
  { icon: '⏱️', title: 'Contra cronometru', text: 'Exersezi decizii sub presiune — ezitarea are și ea o consecință.' },
  { icon: '💡', title: 'Consecințe și explicații', text: 'Vezi imediat ce s-ar fi întâmplat după fiecare alegere și de ce.' },
  { icon: '🏛️', title: 'Surse oficiale', text: 'Bazat pe ghidurile Fii Pregătit (DSU), IGSU și ale altor instituții.' },
];

export function HomePage() {
  return (
    <>
      <section className="bg-navy-900 text-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 md:grid-cols-[1.4fr_1fr] md:items-center md:py-20">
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

          <div className="rounded-3xl bg-navy-800 p-6 shadow-xl">
            <p className="text-sm font-semibold uppercase tracking-wide text-navy-300">În caz de urgență</p>
            <p className="mt-2 text-6xl font-extrabold text-accent-400">112</p>
            <p className="mt-3 leading-relaxed text-navy-100">
              Platforma completează resursele oficiale, nu le înlocuiește. Pentru dezastre majore, urmează
              instrucțiunile autorităților.
            </p>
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
    </>
  );
}
