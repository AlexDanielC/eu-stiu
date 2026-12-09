import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BadgeGrid } from '../components/progress/BadgeGrid';
import { CategoryChart, EvolutionChart, ReactionChart } from '../components/progress/ProgressCharts';
import { ScoreRing } from '../components/progress/ScoreRing';
import { useContentVersion } from '../hooks/useContentVersion';
import { useLearner } from '../hooks/useLearner';
import { usePlan } from '../hooks/usePlan';
import { useScrollToHash } from '../hooks/useScrollToHash';
import { LessonRepository } from '../repositories/LessonRepository';
import { badgeService } from '../services/badgeService';
import {
  byCategory, nextSteps, readiness, roundHistory, scoreMessage, takeSnapshot, WEIGHTS,
} from '../services/readinessService';

/**
 * „Progresul meu” (etapa 6): scorul de pregătire, sfaturile „Următorul pas”, graficele și insignele.
 * Fără cont: varianta de test, cu datele din acest browser (ca la Planul meu).
 */
export function ProgressPage() {
  const { learnerId, isGuest } = useLearner();
  const { plan } = usePlan();
  // O insignă nouă (anunțată de BadgeToast) reîmprospătează pagina.
  const [badgeVersion, setBadgeVersion] = useState(0);
  useEffect(() => badgeService.subscribe(() => setBadgeVersion((n) => n + 1)), []);

  const contentVersion = useContentVersion(); // conținut publicat din editor → scorul se recalculează
  const data = useMemo(() => {
    const snapshot = takeSnapshot(learnerId, plan);
    return {
      score: readiness(snapshot),
      categories: byCategory(snapshot),
      rounds: roundHistory(snapshot),
      advice: nextSteps(snapshot),
      badges: badgeService.list(learnerId, snapshot),
    };
  }, [learnerId, plan, badgeVersion, contentVersion]);

  useScrollToHash(); // linkul „Vezi insignele” (#insigne)

  const { score } = data;
  const message = scoreMessage(score.total);
  const earnedCount = data.badges.filter((state) => state.earned).length;
  const categoryTitle = (id: string | null) => {
    const category = id ? LessonRepository.getCategoryById(id) : undefined;
    return category ? `${category.icon} ${category.title}` : '🎲 Scenarii aleatorii';
  };

  const parts = [
    { icon: '🎯', label: 'Scenarii', value: score.scenarios, weight: WEIGHTS.scenarios, detail: `${score.counts.solved} din ${score.counts.scenarios} rezolvate` },
    { icon: '📖', label: 'Lecții', value: score.lessons, weight: WEIGHTS.lessons, detail: `${score.counts.lessonsDone} din ${score.counts.lessons} terminate` },
    { icon: '🎒', label: 'Planul meu', value: score.plan, weight: WEIGHTS.plan, detail: `completat ${score.plan}%` },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:py-10">
      <header>
        <p className="text-sm font-bold uppercase tracking-wide text-accent-700">Progresul meu</p>
        <h1 className="text-3xl font-extrabold text-navy-900 sm:text-4xl">Cât de pregătit ești?</h1>
        <p className="mt-2 max-w-2xl text-navy-700">
          Scorul tău de pregătire, ce ai exersat până acum și ce poți face ca să fii și mai pregătit.
        </p>
      </header>

      {isGuest && <GuestProgressBanner />}

      {/* ——— Scorul ——— */}
      <section aria-labelledby="scor-titlu" className="relative overflow-hidden rounded-3xl bg-navy-900 p-6 text-white shadow-lg sm:p-8">
        <span aria-hidden="true" className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-accent-500/20 blur-3xl" />
        <span aria-hidden="true" className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-navy-500/40 blur-3xl" />
        <div className="relative flex flex-col items-center gap-8 md:flex-row md:items-center">
          <ScoreRing value={score.total} />
          <div className="w-full flex-1">
            <h2 id="scor-titlu" className="text-2xl font-extrabold sm:text-3xl">{message.title}</h2>
            <p className="mt-1 text-navy-100">{message.text}</p>
            <ul className="mt-5 space-y-3">
              {parts.map((part) => (
                <li key={part.label}>
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="font-semibold"><span aria-hidden="true">{part.icon} </span>{part.label}
                      <span className="font-normal text-navy-200"> · contează {Math.round(part.weight * 100)}%</span>
                    </span>
                    <span className="tabular-nums text-navy-100">{part.detail}</span>
                  </div>
                  <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-label={part.label}
                    aria-valuemin={0} aria-valuemax={100} aria-valuenow={part.value}>
                    <div className="h-full rounded-full bg-gradient-to-r from-accent-400 to-accent-500 transition-[width] duration-1000 ease-out"
                      style={{ width: `${part.value}%` }} />
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs text-navy-200">
              Scorul se calculează din tot ce există acum pe platformă. Când apar scenarii sau lecții noi, scade puțin, până le exersezi și pe ele.
            </p>
          </div>
        </div>
      </section>

      {/* ——— Următorul pas ——— */}
      <section aria-labelledby="pas-titlu">
        <h2 id="pas-titlu" className="text-xl font-bold text-navy-900"><span aria-hidden="true">🧭 </span>Următorul pas</h2>
        {data.advice.length > 0 ? (
          <ol className="mt-4 grid gap-3 md:grid-cols-3">
            {data.advice.map((item, index) => (
              <li key={item.id} className="flex flex-col rounded-3xl border border-navy-100 bg-white p-5 shadow-sm motion-safe:animate-rise"
                style={{ animationDelay: `${index * 90}ms` }}>
                <span className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-navy-900 text-sm font-bold text-white" aria-hidden="true">{index + 1}</span>
                  <span className="text-2xl" aria-hidden="true">{item.icon}</span>
                </span>
                <p className="mt-3 flex-1 text-navy-800">{item.text}</p>
                <Link to={item.to} className="mt-4 self-start rounded-xl bg-accent-700 px-4 py-2 text-sm font-semibold text-white hover:bg-accent-600">
                  {item.action} →
                </Link>
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-4 rounded-3xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-900">
            <span aria-hidden="true">🎉 </span>Ai făcut tot ce există acum pe platformă. Reia din când în când o{' '}
            <Link to="/exerseaza" className="font-semibold underline">rundă de scenarii aleatorii</Link>, ca reflexele să rămână proaspete.
          </p>
        )}
      </section>

      {/* ——— Grafice ——— */}
      <section aria-labelledby="grafice-titlu">
        <h2 id="grafice-titlu" className="text-xl font-bold text-navy-900"><span aria-hidden="true">📊 </span>Cum progresezi</h2>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <EvolutionChart points={data.rounds} categoryTitle={categoryTitle} />
          <CategoryChart categories={data.categories} />
          <ReactionChart categories={data.categories} />
        </div>
      </section>

      {/* ——— Insigne ——— */}
      <section id="insigne" aria-labelledby="insigne-titlu" className="scroll-mt-24">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="insigne-titlu" className="text-xl font-bold text-navy-900"><span aria-hidden="true">🏅 </span>Insignele tale</h2>
          <p className="text-sm font-semibold text-navy-700">{earnedCount} din {data.badges.length} câștigate</p>
        </div>
        <div className="mt-4">
          <BadgeGrid states={data.badges} />
        </div>
      </section>
    </div>
  );
}

/** Varianta de test (ca la Planul meu): totul merge, dar progresul se păstrează doar cu un cont. */
function GuestProgressBanner() {
  return (
    <section aria-label="Progres de test" className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-accent-500 to-accent-600 p-5 text-navy-950 shadow-sm sm:p-6">
      <span aria-hidden="true" className="pointer-events-none absolute bottom-3 right-6 hidden text-7xl opacity-90 drop-shadow-lg motion-safe:animate-float sm:block">🏅</span>
      <p className="text-xs font-bold uppercase tracking-wide">Mod de test</p>
      <p className="mt-1 max-w-xl text-lg font-bold leading-snug">
        Exersezi fără cont: progresul și insignele tale sunt salvate doar temporar, în acest browser.
      </p>
      <p className="mt-1 max-w-xl text-sm font-medium">
        Creează un cont gratuit ca să le păstrezi și să le ai pe orice dispozitiv. Tot ce ai făcut până acum se mută automat în cont.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link to="/inregistrare" className="rounded-xl bg-navy-900 px-4 py-2 text-sm font-semibold text-white hover:bg-navy-800">
          Creează cont gratuit
        </Link>
        <Link to="/autentificare" state={{ from: '/progres' }} className="rounded-xl bg-white/80 px-4 py-2 text-sm font-semibold text-navy-900 hover:bg-white">
          Am cont
        </Link>
      </div>
    </section>
  );
}
