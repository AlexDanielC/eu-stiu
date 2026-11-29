import { useEffect, useRef, useState, type RefObject } from 'react';
import { Link } from 'react-router-dom';
import type { Category, Scenario, ScenarioAnswer } from '../types';
import { useCountdown } from '../hooks/useCountdown';
import { useVibration } from '../hooks/useVibration';
import { LessonRepository } from '../repositories/LessonRepository';
import { correctIndexOf, DANGER_AT_SEC, shuffledOptionOrder, timeLimitOf, WARNING_AT_SEC } from '../services/scenarioService';
import { DifficultyBadge } from './DifficultyBadge';
import { DraftBadge } from './DraftBadge';
import { ScenarioTimer } from './ScenarioTimer';

type Phase = 'reading' | 'answering' | 'feedback';

interface ScenarioPlayerProps {
  scenario: Scenario;
  category: Category | undefined;
  isLast: boolean;
  onAnswered: (answer: ScenarioAnswer) => void;
  onNext: () => void;
}

const LETTERS = ['A', 'B', 'C', 'D'];

/**
 * Un scenariu, în trei faze: citești situația → „Sunt gata!” (apar variantele și pornește
 * cronometrul) → feedback cu consecința alegerii, varianta corectă și „De ce?”.
 */
export function ScenarioPlayer({ scenario, category, isLast, onAnswered, onNext }: ScenarioPlayerProps) {
  const [phase, setPhase] = useState<Phase>('reading');
  const [order] = useState(() => shuffledOptionOrder(scenario));
  const [answer, setAnswer] = useState<ScenarioAnswer | null>(null);
  const limitSec = timeLimitOf(scenario);
  const limitMs = limitSec * 1000;
  const correctIndex = correctIndexOf(scenario);

  const vibration = useVibration();
  const optionsRef = useRef<HTMLHeadingElement>(null);
  const feedbackRef = useRef<HTMLHeadingElement>(null);
  const answerSectionRef = useRef<HTMLElement>(null);

  function finish(chosenIndex: number | null, timeTakenSec: number) {
    const result: ScenarioAnswer = {
      scenarioId: scenario.id,
      chosenIndex,
      isCorrect: chosenIndex === correctIndex,
      timeTakenSec,
    };
    setAnswer(result);
    setPhase('feedback');
    onAnswered(result);
  }

  const countdown = useCountdown(limitMs, phase === 'answering', () => finish(null, limitSec));
  const secondsLeft = Math.ceil(countdown.remainingMs / 1000);

  // Avertizări: la 30 s rămase (doar dacă scenariul are mai mult de 30 s) și în fiecare din ultimele 5 secunde.
  const lastWarnedRef = useRef<number | null>(null);
  const [announcement, setAnnouncement] = useState('');
  useEffect(() => {
    if (phase !== 'answering' || lastWarnedRef.current === secondsLeft) return;
    lastWarnedRef.current = secondsLeft;
    if (limitSec > WARNING_AT_SEC && secondsLeft === WARNING_AT_SEC) {
      vibration.vibrate(200);
      setAnnouncement(`Mai ai ${WARNING_AT_SEC} de secunde.`);
    } else if (secondsLeft > 0 && secondsLeft <= DANGER_AT_SEC) {
      vibration.vibrate(100);
      if (secondsLeft === DANGER_AT_SEC) setAnnouncement(`Mai ai ${DANGER_AT_SEC} secunde!`);
    }
  }, [phase, secondsLeft, limitSec, vibration]);

  useEffect(() => {
    if (phase === 'answering') {
      // Pe telefon variantele ar ajunge sub marginea ecranului: derulăm cât să se vadă cronometrul
      // și toate variantele (situația rămâne deasupra, cât încape). Pe desktop nu se mișcă nimic.
      optionsRef.current?.focus({ preventScroll: true });
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      answerSectionRef.current?.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
    }
    if (phase === 'feedback') feedbackRef.current?.focus();
  }, [phase]);

  function choose(index: number) {
    if (phase !== 'answering') return;
    finish(index, Math.round(countdown.elapsedMs() / 100) / 10);
  }

  const relatedLesson = scenario.relatedLessonSlug ? LessonRepository.getLessonBySlug(scenario.relatedLessonSlug) : undefined;
  const lessonCategory = relatedLesson ? LessonRepository.getCategoryById(relatedLesson.categoryId) : undefined;

  return (
    <article className="space-y-6" aria-labelledby={`scenariu-${scenario.id}`} data-phase={phase} data-category={scenario.categoryId}>
      <section className="rounded-3xl border border-navy-100 bg-white p-5 shadow-sm sm:p-7 motion-safe:animate-rise">
        <div className="flex flex-wrap items-center gap-2 text-xs text-navy-500">
          {category && <span className="font-semibold text-navy-700">{category.icon} {category.title}</span>}
          <DifficultyBadge difficulty={scenario.difficulty} />
          <span>⏱ {limitSec} s</span>
          {scenario.isDraft && <DraftBadge />}
        </div>
        <h2 id={`scenariu-${scenario.id}`} className="mt-3 text-2xl font-bold text-navy-900">{scenario.title}</h2>
        {scenario.image && (
          <img src={scenario.image} alt={scenario.imageAlt ?? ''} className="mt-4 w-full rounded-2xl object-cover" />
        )}
        <p className="mt-3 whitespace-pre-line text-lg leading-relaxed text-navy-800">{scenario.situation}</p>

        {phase === 'reading' && (
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={() => setPhase('answering')}
              className="rounded-xl bg-accent-700 px-6 py-3 text-lg font-bold text-white shadow hover:bg-accent-600"
            >
              Sunt gata!
            </button>
            <p className="text-sm text-navy-700">
              Când apeși, apar variantele și ai <strong>{limitSec} de secunde</strong> să alegi. Situația rămâne vizibilă.
            </p>
          </div>
        )}
      </section>

      {phase !== 'reading' && (
        <section ref={answerSectionRef} className="scroll-mt-20 rounded-3xl border border-navy-100 bg-white p-5 shadow-sm sm:p-7" aria-labelledby={`variante-${scenario.id}`}>
          {phase === 'answering' && (
            <ScenarioTimer remainingMs={countdown.remainingMs} limitMs={limitMs} paused={countdown.paused} vibration={vibration} />
          )}
          <p className="sr-only" aria-live="assertive">{phase === 'answering' ? announcement : ''}</p>

          <h3 id={`variante-${scenario.id}`} ref={optionsRef} tabIndex={-1} className="mt-5 text-lg font-bold text-navy-900 outline-none">
            Ce faci?
          </h3>
          <ul className="mt-3 space-y-2">
            {order.map((optionIndex, position) => {
              const option = scenario.options[optionIndex];
              if (!option) return null;
              return (
                <li key={optionIndex} className="motion-safe:animate-rise" style={{ animationDelay: `${position * 70}ms` }}>
                  <button
                    type="button"
                    onClick={() => choose(optionIndex)}
                    disabled={phase !== 'answering'}
                    aria-pressed={answer?.chosenIndex === optionIndex}
                    data-option-index={optionIndex}
                    className={optionClass(phase, answer, optionIndex, correctIndex)}
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-navy-100 text-sm font-bold text-navy-800">
                      {LETTERS[position]}
                    </span>
                    <span className="flex-1">{option.text}</span>
                    {phase === 'feedback' && optionIndex === correctIndex && <span aria-label="varianta corectă">✅</span>}
                    {phase === 'feedback' && answer?.chosenIndex === optionIndex && !answer.isCorrect && <span aria-label="alegerea ta">❌</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {phase === 'feedback' && answer && (
        <Feedback
          scenario={scenario}
          answer={answer}
          correctIndex={correctIndex}
          headingRef={feedbackRef}
          lessonLink={relatedLesson && lessonCategory ? { title: relatedLesson.title, to: `/categorii/${lessonCategory.slug}/${relatedLesson.slug}` } : undefined}
          isLast={isLast}
          onNext={onNext}
        />
      )}
    </article>
  );
}

interface FeedbackProps {
  scenario: Scenario;
  answer: ScenarioAnswer;
  correctIndex: number;
  headingRef: RefObject<HTMLHeadingElement>;
  lessonLink?: { title: string; to: string };
  isLast: boolean;
  onNext: () => void;
}

function Feedback({ scenario, answer, correctIndex, headingRef, lessonLink, isLast, onNext }: FeedbackProps) {
  const timedOut = answer.chosenIndex === null;
  const chosen = answer.chosenIndex === null ? undefined : scenario.options[answer.chosenIndex];
  const correct = scenario.options[correctIndex];
  const others = scenario.options
    .map((option, index) => ({ option, index }))
    .filter(({ index }) => index !== correctIndex && index !== answer.chosenIndex);

  const tone = answer.isCorrect
    ? { box: 'border-emerald-300 bg-emerald-50', title: 'text-emerald-900', icon: '✅', label: 'Corect!' }
    : timedOut
      ? { box: 'border-amber-300 bg-amber-50', title: 'text-amber-900', icon: '⌛', label: 'Timpul a expirat' }
      : { box: 'border-rose-300 bg-rose-50', title: 'text-rose-900', icon: '❌', label: 'Greșit' };

  return (
    <section className="space-y-4" aria-live="polite" data-result={answer.isCorrect ? 'correct' : timedOut ? 'timeout' : 'wrong'}>
      <div className={`rounded-3xl border p-5 sm:p-6 ${tone.box} ${answer.isCorrect ? 'motion-safe:animate-pop' : 'motion-safe:animate-shake'}`}>
        <h3 ref={headingRef} tabIndex={-1} className={`flex items-center gap-2 text-xl font-bold outline-none ${tone.title}`}>
          <span aria-hidden="true">{tone.icon}</span> {tone.label}
          {!timedOut && <span className="text-sm font-medium opacity-80">· ai răspuns în {answer.timeTakenSec.toLocaleString('ro-RO')} s</span>}
        </h3>
        <p className="mt-2 leading-relaxed text-navy-900">
          {timedOut ? (
            <><strong>Nu ai reacționat la timp. </strong>{scenario.timeoutConsequence}</>
          ) : (
            <><strong>Ce s-ar fi întâmplat: </strong>{chosen?.consequence}</>
          )}
        </p>
        {!answer.isCorrect && correct && (
          <div className="mt-4 rounded-2xl border border-emerald-200 bg-white p-4">
            <p className="text-sm font-semibold uppercase tracking-wide text-emerald-800">Varianta corectă</p>
            <p className="mt-1 font-semibold text-navy-900">{correct.text}</p>
            <p className="mt-1 text-navy-800">{correct.consequence}</p>
          </div>
        )}
      </div>

      <div className="rounded-3xl border border-navy-100 bg-white p-5 sm:p-6 motion-safe:animate-rise">
        <h3 className="flex items-center gap-2 text-lg font-bold text-navy-900"><span aria-hidden="true">💡</span> De ce?</h3>
        <p className="mt-2 leading-relaxed text-navy-800">{scenario.explanation}</p>

        {others.length > 0 && (
          <details className="group mt-4 rounded-2xl bg-navy-50 p-4">
            <summary className="cursor-pointer font-semibold text-navy-900">Ce s-ar fi întâmplat la celelalte variante</summary>
            <ul className="mt-3 space-y-3">
              {others.map(({ option, index }) => (
                <li key={index} className="text-sm">
                  <p className="font-semibold text-navy-900">{option.text}</p>
                  <p className="mt-0.5 text-navy-700">{option.consequence}</p>
                </li>
              ))}
            </ul>
          </details>
        )}

        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {lessonLink && (
            <Link to={lessonLink.to} className="font-semibold text-accent-700 hover:underline">
              📖 Lecția: {lessonLink.title}
            </Link>
          )}
          {scenario.sources.map((source) => (
            <a key={source.url + source.title} href={source.url} target="_blank" rel="noopener noreferrer" className="text-navy-700 hover:underline">
              Sursă: {source.publisher} ↗
            </a>
          ))}
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={onNext}
          className="rounded-xl bg-navy-900 px-6 py-3 font-semibold text-white hover:bg-navy-700"
        >
          {isLast ? 'Vezi rezultatul rundei →' : 'Următorul scenariu →'}
        </button>
      </div>
    </section>
  );
}

function optionClass(phase: Phase, answer: ScenarioAnswer | null, index: number, correctIndex: number): string {
  const base = 'flex w-full items-center gap-3 rounded-xl border-2 px-4 py-3 text-left font-medium transition';
  if (phase === 'answering') {
    return `${base} border-navy-100 bg-white text-navy-900 hover:border-accent-400 hover:bg-accent-50 active:scale-[0.99]`;
  }
  if (index === correctIndex) return `${base} cursor-default border-emerald-400 bg-emerald-50 text-navy-900`;
  if (answer?.chosenIndex === index) return `${base} cursor-default border-rose-400 bg-rose-50 text-navy-900`;
  return `${base} cursor-default border-navy-100 bg-white text-navy-500 opacity-60`;
}
