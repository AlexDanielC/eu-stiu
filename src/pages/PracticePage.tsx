import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { Category, Scenario, ScenarioAnswer } from '../types';
import { AccountInvite } from '../components/AccountInvite';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { Disclaimer } from '../components/Disclaimer';
import { RoundSummary } from '../components/RoundSummary';
import { ScenarioPlayer } from '../components/ScenarioPlayer';
import { useAuth } from '../hooks/useAuth';
import { useLearner } from '../hooks/useLearner';
import { LessonRepository } from '../repositories/LessonRepository';
import { badgeService } from '../services/badgeService';
import { buildRound, ROUND_SIZE, scenarioService, scenariosForCategory } from '../services/scenarioService';
import { NotFoundPage } from './NotFoundPage';

type Phase = 'intro' | 'playing' | 'summary';

/**
 * Runda de exercițiu: pe o categorie (/categorii/:slug/exerseaza)
 * sau amestecată, din toate categoriile (/exerseaza).
 */
export function PracticePage() {
  const { categorySlug } = useParams();
  const category = categorySlug ? LessonRepository.getCategoryBySlug(categorySlug) : undefined;
  if (categorySlug && !category) return <NotFoundPage />;
  return <Practice key={categorySlug ?? 'amestecat'} category={category ?? null} />;
}

function Practice({ category }: { category: Category | null }) {
  const { user } = useAuth();
  const { learnerId } = useLearner();
  const [pool] = useState(() => scenariosForCategory(category?.id ?? null));
  const [phase, setPhase] = useState<Phase>('intro');
  const [round, setRound] = useState<Scenario[]>([]);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<ScenarioAnswer[]>([]);
  const [roundNo, setRoundNo] = useState(0);
  const comeback = useRef(false);
  // Runda părăsită înainte de final: insigna „Nu renunț” se acordă oricum, la ieșire.
  useEffect(() => () => {
    if (comeback.current) badgeService.award(learnerId, 'nu-renunt');
  }, [learnerId]);

  const title = category ? category.title : 'Scenarii aleatorii';
  const crumbs = category
    ? [{ label: 'Acasă', to: '/' }, { label: 'Categorii', to: '/categorii' }, { label: category.title, to: `/categorii/${category.slug}` }, { label: 'Exersează' }]
    : [{ label: 'Acasă', to: '/' }, { label: 'Categorii', to: '/categorii' }, { label: 'Scenarii aleatorii' }];
  const exitTo = category ? `/categorii/${category.slug}` : '/categorii';

  function start(scenarios: Scenario[]) {
    setRound(buildRound(scenarios));
    setIndex(0);
    setAnswers([]);
    setRoundNo((n) => n + 1);
    setPhase('playing');
    window.scrollTo(0, 0);
  }

  function handleAnswered(answer: ScenarioAnswer) {
    setAnswers((current) => [...current, answer]);
    // Cu cont: în cont; fără cont: temporar în browser (varianta de test, etapa 6).
    // „Nu renunț” se acordă la finalul rundei, ca anunțul să nu apară peste scenariul următor.
    if (scenarioService.recordAnswer(learnerId, answer)) comeback.current = true;
  }

  function handleNext() {
    if (index + 1 < round.length) {
      setIndex(index + 1);
      window.scrollTo(0, 0);
      return;
    }
    scenarioService.recordRound(learnerId, category?.id ?? null, answers);
    if (comeback.current) badgeService.award(learnerId, 'nu-renunt');
    comeback.current = false;
    badgeService.check(learnerId);
    setPhase('summary');
    window.scrollTo(0, 0);
  }

  const current = round[index];

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Breadcrumbs items={crumbs} />

      {phase === 'intro' && (
        <Intro title={title} category={category} available={pool.length} isLoggedIn={Boolean(user)} onStart={() => start(pool)} />
      )}

      {phase !== 'intro' && (
        <h1 className="sr-only">{category ? `Exersează: ${category.title}` : 'Scenarii aleatorii'}</h1>
      )}

      {phase === 'playing' && current && (
        <div className="mt-6 space-y-6">
          <RoundProgress index={index} total={round.length} answers={answers} exitTo={exitTo} />
          {!user && index === 0 && <AccountInvite compact />}
          <ScenarioPlayer
            key={`${roundNo}-${current.id}`}
            scenario={current}
            category={LessonRepository.getCategoryById(current.categoryId)}
            isLast={index + 1 === round.length}
            onAnswered={handleAnswered}
            onNext={handleNext}
          />
        </div>
      )}

      {phase === 'summary' && (
        <div className="mt-6">
          <RoundSummary
            scenarios={round}
            answers={answers}
            isLoggedIn={Boolean(user)}
            lessonsLink={lessonsLinkFor(category)}
            onRetry={() => start(round)}
            onRetryWrong={() => start(round.filter((s) => answers.some((a) => a.scenarioId === s.id && !a.isCorrect)))}
          />
        </div>
      )}

      <div className="mt-10">
        <Disclaimer />
      </div>
    </div>
  );
}

function lessonsLinkFor(category: Category | null): { label: string; to: string } {
  if (!category) return { label: 'Vezi lecțiile din categorii', to: '/categorii' };
  const lessons = LessonRepository.getLessonsByCategory(category.id);
  const only = lessons.length === 1 ? lessons[0] : undefined;
  if (only) return { label: 'Citește lecția', to: `/categorii/${category.slug}/${only.slug}` };
  return { label: 'Vezi lecțiile', to: `/categorii/${category.slug}` };
}

interface IntroProps {
  title: string;
  category: Category | null;
  available: number;
  isLoggedIn: boolean;
  onStart: () => void;
}

function Intro({ title, category, available, isLoggedIn, onStart }: IntroProps) {
  const size = Math.min(ROUND_SIZE, available);
  const steps = [
    { icon: '📖', text: 'Citești situația, în ritmul tău.' },
    { icon: '▶️', text: 'Apeși „Sunt gata!” — apar variantele și pornește cronometrul.' },
    { icon: '⏱', text: 'Alegi ce ai face. Dacă timpul expiră, contează ca greșit — ezitarea are și ea o consecință.' },
    { icon: '💡', text: 'Vezi imediat ce s-ar fi întâmplat și de ce.' },
  ];

  return (
    <div className="mt-6 space-y-6">
      <header className="rounded-3xl bg-navy-900 p-6 text-white md:p-8 motion-safe:animate-rise">
        <p className="text-sm font-semibold uppercase tracking-wide text-accent-400">
          {category ? 'Exersează' : 'Rundă amestecată, din toate categoriile'}
        </p>
        <h1 className="mt-2 flex items-center gap-3 text-3xl font-extrabold md:text-4xl">
          <span aria-hidden="true">{category ? category.icon : '🎲'}</span> {title}
        </h1>
        <p className="mt-3 text-navy-100">
          {available === 0
            ? 'Încă nu există scenarii aici.'
            : `O rundă de ${size} ${size === 1 ? 'scenariu' : 'scenarii'}, în ordine amestecată. Scorul e simplu: corect sau greșit.`}
        </p>
      </header>

      {available === 0 ? (
        <div className="rounded-2xl border border-dashed border-navy-200 bg-white p-8 text-center">
          <p className="font-semibold text-navy-900">Scenariile pentru această categorie sunt în lucru.</p>
          <Link to="/categorii" className="mt-3 inline-block font-semibold text-accent-700 hover:underline">← Alege altă categorie</Link>
        </div>
      ) : (
        <>
          <ol className="grid gap-3 sm:grid-cols-2">
            {steps.map((step, i) => (
              <li key={step.text} className="flex gap-3 rounded-2xl bg-white p-4 shadow-sm motion-safe:animate-rise" style={{ animationDelay: `${i * 80}ms` }}>
                <span className="text-2xl" aria-hidden="true">{step.icon}</span>
                <span className="text-sm leading-relaxed text-navy-800">{step.text}</span>
              </li>
            ))}
          </ol>
          {!isLoggedIn && <AccountInvite />}
          <button
            type="button"
            onClick={onStart}
            className="w-full rounded-2xl bg-accent-700 px-6 py-4 text-lg font-bold text-white shadow hover:bg-accent-600 sm:w-auto"
          >
            Începe runda →
          </button>
        </>
      )}
    </div>
  );
}

function RoundProgress({ index, total, answers, exitTo }: { index: number; total: number; answers: ScenarioAnswer[]; exitTo: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <p className="text-sm font-semibold text-navy-800">Scenariul {index + 1} din {total}</p>
        <ol className="flex gap-1.5" aria-hidden="true">
          {Array.from({ length: total }, (_, i) => {
            const answer = answers[i];
            const color = answer ? (answer.isCorrect ? 'bg-emerald-500' : 'bg-rose-500') : i === index ? 'bg-accent-500' : 'bg-navy-200';
            return <li key={i} className={`h-2.5 w-2.5 rounded-full ${color}`} />;
          })}
        </ol>
      </div>
      <Link to={exitTo} className="text-sm font-semibold text-navy-500 hover:text-navy-900 hover:underline">
        Ieși din rundă
      </Link>
    </div>
  );
}
