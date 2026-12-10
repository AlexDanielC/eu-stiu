import { useEffect, useRef } from 'react';
import { PrepNote } from './PrepNote';
import { Link } from 'react-router';
import type { Scenario, ScenarioAnswer } from '../types';
import { AccountInvite } from './AccountInvite';

interface RoundSummaryProps {
  scenarios: Scenario[];
  answers: ScenarioAnswer[];
  isLoggedIn: boolean;
  lessonsLink: { label: string; to: string };
  onRetry: () => void;
  onRetryWrong: () => void;
}

function verdict(correct: number, total: number): { icon: string; text: string } {
  if (correct === total) return { icon: '🏆', text: 'Perfect! Ai reacționat corect în toate situațiile.' };
  if (correct / total >= 0.6) return { icon: '💪', text: 'Bine! Mai exersează situațiile greșite ca să le fixezi.' };
  return { icon: '📚', text: 'Merită să reiei lecția și apoi să mai încerci o rundă.' };
}

export function RoundSummary({ scenarios, answers, isLoggedIn, lessonsLink, onRetry, onRetryWrong }: RoundSummaryProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const correct = answers.filter((answer) => answer.isCorrect).length;
  const total = answers.length;
  const hasWrong = correct < total;
  const { icon, text } = verdict(correct, total);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <section className="space-y-6" aria-labelledby="rezumat-titlu" data-testid="round-summary">
      <div className="rounded-3xl bg-navy-900 p-6 text-center text-white shadow-lg sm:p-8 motion-safe:animate-pop">
        <p className="text-5xl" aria-hidden="true">{icon}</p>
        <h2 id="rezumat-titlu" ref={headingRef} tabIndex={-1} className="mt-3 text-3xl font-extrabold outline-none">
          {correct} din {total} corecte
        </h2>
        <p className="mt-2 text-navy-100">{text}</p>
        {isLoggedIn && <p className="mt-2 text-sm text-accent-400">✓ Rezultatele tale au fost salvate.</p>}
      </div>

      <PrepNote variant="inline" />

      <ol className="space-y-3">
        {answers.map((answer, index) => {
          const scenario = scenarios.find((item) => item.id === answer.scenarioId);
          if (!scenario) return null;
          const chosen = answer.chosenIndex === null ? null : scenario.options[answer.chosenIndex];
          const correctOption = scenario.options.find((option) => option.isCorrect);
          return (
            <li
              key={answer.scenarioId}
              className="rounded-2xl border border-navy-100 bg-white p-4 motion-safe:animate-rise"
              style={{ animationDelay: `${index * 80}ms` }}
            >
              <p className="flex items-start gap-2 font-semibold text-navy-900">
                <span aria-hidden="true">{answer.isCorrect ? '✅' : answer.chosenIndex === null ? '⌛' : '❌'}</span>
                <span>{scenario.title}</span>
                <span className="sr-only">{answer.isCorrect ? ' — corect' : ' — greșit'}</span>
              </p>
              <dl className="mt-2 grid gap-1 text-sm sm:grid-cols-[auto_1fr] sm:gap-x-3">
                <dt className="text-navy-500">Ai ales:</dt>
                <dd className={answer.isCorrect ? 'text-emerald-800' : 'text-rose-800'}>
                  {chosen ? chosen.text : 'Timpul a expirat — nicio alegere'}
                </dd>
                {!answer.isCorrect && correctOption && (
                  <>
                    <dt className="text-navy-500">Corect era:</dt>
                    <dd className="text-emerald-800">{correctOption.text}</dd>
                  </>
                )}
              </dl>
            </li>
          );
        })}
      </ol>

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        {hasWrong && (
          <button type="button" onClick={onRetryWrong} className="rounded-xl bg-accent-700 px-5 py-3 font-semibold text-white hover:bg-accent-600">
            Exersează doar ce ai greșit
          </button>
        )}
        <button type="button" onClick={onRetry} className={hasWrong
          ? 'rounded-xl border border-navy-200 bg-white px-5 py-3 font-semibold text-navy-800 hover:bg-navy-50'
          : 'rounded-xl bg-accent-700 px-5 py-3 font-semibold text-white hover:bg-accent-600'}>
          Reia runda
        </button>
        <Link to={lessonsLink.to} className="rounded-xl border border-navy-200 bg-white px-5 py-3 text-center font-semibold text-navy-800 hover:bg-navy-50">
          {lessonsLink.label}
        </Link>
      </div>

      {!isLoggedIn && <AccountInvite />}
    </section>
  );
}
