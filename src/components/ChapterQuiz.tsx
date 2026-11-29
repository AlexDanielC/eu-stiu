import { useState } from 'react';
import type { QuizQuestion } from '../types';

interface ChapterQuizProps {
  quiz: QuizQuestion[];
  quizId: string;
  /** Apelat la fiecare „Verifică răspunsurile”, cu numărul de răspunsuri corecte. */
  onSubmit?: (score: number) => void;
}

export function ChapterQuiz({ quiz, quizId, onSubmit }: ChapterQuizProps) {
  const [answers, setAnswers] = useState<(number | null)[]>(() => quiz.map(() => null));
  const [submitted, setSubmitted] = useState(false);

  if (quiz.length === 0) return null;

  const allAnswered = answers.every((answer) => answer !== null);
  const score = answers.filter((answer, index) => answer === quiz[index]?.correctIndex).length;

  function choose(questionIndex: number, optionIndex: number) {
    if (submitted) return;
    setAnswers((current) => current.map((value, i) => (i === questionIndex ? optionIndex : value)));
  }

  function reset() {
    setAnswers(quiz.map(() => null));
    setSubmitted(false);
  }

  return (
    <section className="rounded-2xl border border-navy-100 bg-white p-5 shadow-sm" aria-labelledby={`${quizId}-title`}>
      <h3 id={`${quizId}-title`} className="flex items-center gap-2 text-lg font-bold text-navy-900">
        <span aria-hidden="true">🧠</span> Verifică-ți cunoștințele
      </h3>

      <ol className="mt-4 space-y-6">
        {quiz.map((item, qIndex) => {
          const selected = answers[qIndex];
          const isCorrect = selected === item.correctIndex;
          return (
            <li key={item.question}>
              <fieldset>
                <legend className="font-semibold text-navy-900">
                  {qIndex + 1}. {item.question}
                </legend>
                <div className="mt-3 space-y-2">
                  {item.options.map((option, oIndex) => (
                    <label key={option} className={optionClass(submitted, selected === oIndex, oIndex === item.correctIndex)}>
                      <input
                        type="radio"
                        name={`${quizId}-q${qIndex}`}
                        className="h-4 w-4 accent-accent-600"
                        checked={selected === oIndex}
                        disabled={submitted}
                        onChange={() => choose(qIndex, oIndex)}
                      />
                      <span>{option}</span>
                    </label>
                  ))}
                </div>
                {submitted && (
                  <p className={`mt-2 text-sm ${isCorrect ? 'text-emerald-800' : 'text-rose-800'}`} role="status">
                    <strong>{isCorrect ? 'Corect! ' : 'Greșit. '}</strong>
                    {item.explanation}
                  </p>
                )}
              </fieldset>
            </li>
          );
        })}
      </ol>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        {submitted ? (
          <>
            <p className="font-semibold text-navy-900" role="status">
              Scor: {score} din {quiz.length}
              {score === quiz.length ? ' — excelent! 🎉' : ''}
            </p>
            <button type="button" onClick={reset} className="rounded-xl border border-navy-200 px-4 py-2 font-semibold text-navy-800 hover:bg-navy-50">
              Încearcă din nou
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => {
              setSubmitted(true);
              onSubmit?.(score);
            }}
            disabled={!allAnswered}
            className="rounded-xl bg-accent-700 px-5 py-2.5 font-semibold text-white hover:bg-accent-600 disabled:cursor-not-allowed disabled:bg-navy-200 disabled:text-navy-500"
          >
            Verifică răspunsurile
          </button>
        )}
        {!submitted && !allAnswered && <p className="text-sm text-navy-500">Răspunde la toate întrebările.</p>}
      </div>
    </section>
  );
}

function optionClass(submitted: boolean, isSelected: boolean, isCorrect: boolean): string {
  const base = 'flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 transition';
  if (!submitted) {
    return `${base} ${isSelected ? 'border-accent-500 bg-accent-50' : 'border-navy-100 hover:border-navy-300'}`;
  }
  if (isCorrect) return `${base} cursor-default border-emerald-400 bg-emerald-50`;
  if (isSelected) return `${base} cursor-default border-rose-400 bg-rose-50`;
  return `${base} cursor-default border-navy-100 opacity-70`;
}
