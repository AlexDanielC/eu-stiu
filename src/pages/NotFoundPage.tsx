import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLearner } from '../hooks/useLearner';
import { badgeService } from '../services/badgeService';

interface Option {
  text: string;
  consequence: string;
  isCorrect: boolean;
}

const OPTIONS: Option[] = [
  {
    text: 'Sun la 112',
    consequence:
      'Operatorii 112 sunt minunați, dar nu repară linkuri. Și apelurile nejustificate la 112 se amendează — păstrează numărul pentru urgențe reale!',
    isCorrect: false,
  },
  {
    text: 'Intru în panică și dau refresh de 47 de ori',
    consequence: 'Pagina tot nu există. Regula nr. 1 în orice situație: păstrează-ți calmul. Panica n-a reparat niciodată nimic.',
    isCorrect: false,
  },
  {
    text: 'Mă adăpostesc sub birou',
    consequence: 'Reflex excelent la cutremur! Doar că aici nu se mișcă nimic — doar linkul e stricat. Poți ieși de sub birou.',
    isCorrect: false,
  },
  {
    text: 'Merg la punctul de întâlnire stabilit: pagina principală',
    consequence: 'Orice plan de urgență bun are un punct de întâlnire. Al nostru e pagina principală.',
    isCorrect: true,
  },
];

const TIME_LIMIT = 404;

export function NotFoundPage() {
  const [chosen, setChosen] = useState<number | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(TIME_LIMIT);
  const solved = chosen !== null && OPTIONS[chosen]?.isCorrect === true;
  const { learnerId } = useLearner();

  // Insigna-glumă „Evacuare reușită” se salvează acum (etapa 6), în cont sau, fără cont, în browser.
  useEffect(() => {
    if (solved) badgeService.award(learnerId, 'evacuare-reusita');
  }, [solved, learnerId]);

  useEffect(() => {
    if (solved || secondsLeft <= 0) return;
    const timer = window.setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [solved, secondsLeft]);

  const selected = chosen === null ? null : OPTIONS[chosen];

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 md:py-14">
      <div className="text-center">
        <LifebuoyIllustration />
        <h1 className="mt-6 text-3xl font-extrabold text-navy-900 md:text-4xl">Ups! Pagina asta a fost evacuată.</h1>
        <p className="mx-auto mt-3 max-w-xl text-lg text-navy-700">
          Fără griji — nu e o urgență. Doar un link care s-a rătăcit. Dar, dacă tot ești aici, hai să exersăm puțin.
        </p>
      </div>

      <section className="mt-10 rounded-3xl border border-navy-100 bg-white p-5 shadow-sm sm:p-7" aria-labelledby="scenariu-404">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="rounded-full bg-accent-50 px-3 py-1 text-sm font-semibold text-accent-700">🎯 Scenariu-surpriză</p>
          <p className={`text-sm font-semibold tabular-nums ${solved ? 'text-emerald-700' : 'text-navy-500'}`} aria-live="off">
            ⏱ {solved ? 'Rezolvat!' : secondsLeft > 0 ? `${secondsLeft} s` : 'Timpul a expirat (dar te așteptăm oricum)'}
          </p>
        </div>
        <h2 id="scenariu-404" className="mt-4 text-xl font-bold text-navy-900">
          Ai ajuns pe o pagină care nu există. Ce faci?
        </h2>

        <ul className="mt-4 space-y-2">
          {OPTIONS.map((option, index) => (
            <li key={option.text}>
              <button
                type="button"
                onClick={() => setChosen(index)}
                disabled={solved}
                aria-pressed={chosen === index}
                className={optionClass(chosen === index, option.isCorrect, solved)}
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-navy-100 text-sm font-bold text-navy-800">
                  {String.fromCharCode(65 + index)}
                </span>
                <span>{option.text}</span>
              </button>
            </li>
          ))}
        </ul>

        <div aria-live="polite">
          {selected && (
            <div
              className={`mt-5 rounded-2xl p-4 ${
                selected.isCorrect ? 'border border-emerald-200 bg-emerald-50 text-emerald-900' : 'border border-rose-200 bg-rose-50 text-rose-900'
              }`}
            >
              <p>
                <strong>{selected.isCorrect ? 'Corect! ' : 'Hmm, nu chiar. '}</strong>
                {selected.consequence}
              </p>
              {!selected.isCorrect && <p className="mt-1 text-sm">Mai încearcă o dată.</p>}
            </div>
          )}
        </div>

        {solved && (
          <div className="mt-5 flex flex-col items-start gap-4 rounded-2xl bg-navy-900 p-5 text-white sm:flex-row sm:items-center sm:justify-between">
            <p>
              <span className="text-2xl" aria-hidden="true">🏅</span>{' '}
              <strong className="text-accent-400">Insignă deblocată:</strong> Evacuare reușită
            </p>
            <Link to="/" className="rounded-xl bg-accent-500 px-5 py-2.5 font-semibold text-navy-950 hover:bg-accent-400">
              Spre punctul de întâlnire →
            </Link>
          </div>
        )}
      </section>

      <p className="mt-8 text-center text-sm text-navy-500">
        Te grăbești?{' '}
        <Link to="/" className="font-semibold text-accent-700 hover:underline">Sari direct la pagina principală</Link>
        {' '}sau{' '}
        <Link to="/categorii" className="font-semibold text-accent-700 hover:underline">vezi categoriile</Link>.
      </p>
    </div>
  );
}

function optionClass(isSelected: boolean, isCorrect: boolean, solved: boolean): string {
  const base = 'flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left font-medium transition';
  if (isSelected && isCorrect) return `${base} border-emerald-400 bg-emerald-50 text-navy-900`;
  if (isSelected) return `${base} border-rose-300 bg-rose-50 text-navy-900`;
  if (solved) return `${base} cursor-default border-navy-100 text-navy-500 opacity-60`;
  return `${base} border-navy-100 text-navy-900 hover:border-accent-400 hover:bg-accent-50`;
}

/** „404” în care zero-ul e un colac de salvare care plutește pe valuri. */
function LifebuoyIllustration() {
  return (
    <svg viewBox="0 0 360 170" className="mx-auto w-full max-w-sm" role="img" aria-label="Cifrele 404, cu un colac de salvare în locul lui zero, plutind pe valuri">
      <style>{`
        .bob { animation: bob 3s ease-in-out infinite; transform-origin: 180px 78px; }
        .wave { animation: drift 4s ease-in-out infinite alternate; }
        @keyframes bob { 0%,100% { transform: translateY(0) rotate(-6deg); } 50% { transform: translateY(-7px) rotate(6deg); } }
        @keyframes drift { from { transform: translateX(-10px); } to { transform: translateX(10px); } }
        @media (prefers-reduced-motion: reduce) { .bob, .wave { animation: none; } }
      `}</style>

      <text x="72" y="118" textAnchor="middle" fontSize="110" fontWeight="800" fill="var(--color-navy-900)" fontFamily="inherit">4</text>
      <text x="288" y="118" textAnchor="middle" fontSize="110" fontWeight="800" fill="var(--color-navy-900)" fontFamily="inherit">4</text>

      <g className="bob">
        <circle cx="180" cy="78" r="46" fill="var(--color-accent-500)" />
        {/* segmente albe ale colacului */}
        {[0, 90, 180, 270].map((angle) => (
          <path
            key={angle}
            d="M180 32 A46 46 0 0 1 212.5 45.5 L197.7 60.3 A25 25 0 0 0 180 53 Z"
            fill="white"
            transform={`rotate(${angle + 22} 180 78)`}
          />
        ))}
        <circle cx="180" cy="78" r="25" fill="var(--color-surface)" />
        <circle cx="180" cy="78" r="46" fill="none" stroke="var(--color-navy-900)" strokeWidth="3" />
        <circle cx="180" cy="78" r="25" fill="none" stroke="var(--color-navy-900)" strokeWidth="3" />
        {/* frânghia */}
        <path d="M137 63 Q180 20 223 63 M137 93 Q180 136 223 93" fill="none" stroke="var(--color-navy-700)" strokeWidth="2" strokeDasharray="4 4" opacity="0.5" />
      </g>

      <g className="wave" fill="none" strokeLinecap="round" strokeWidth="5">
        <path d="M20 140 q20 -12 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0" stroke="var(--color-navy-300)" />
        <path d="M0 156 q20 -12 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0" stroke="var(--color-navy-200)" />
      </g>
    </svg>
  );
}
