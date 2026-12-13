import { useState } from 'react';
import { INTERACTIVE_TYPES } from '../interactive';
import type { ChoiceBlock as ChoiceBlockData } from '../../types';
import type { BlockDefinition, BlockProps } from '../types';
import { requireText } from '../types';

const LETTERS = 'ABCD';

/**
 * „Mini-scenariu”: un „Ce ai face?” direct în lecție, fără cronometru (puntea dintre lecție și simulator).
 * O singură alegere: vezi consecința ei și, dacă n-a fost cea bună, și varianta bună.
 */
function ChoiceBlockView({ block, onDone }: BlockProps<ChoiceBlockData>) {
  const [chosen, setChosen] = useState<number | null>(null);
  const answered = chosen !== null;
  const picked = answered ? block.options[chosen] : undefined;
  const best = block.options.findIndex((option) => option.isCorrect);

  function choose(index: number) {
    if (answered) return;
    setChosen(index);
    onDone();
  }

  function optionClass(index: number) {
    const base = 'flex w-full items-start gap-3 rounded-xl border-2 p-3 text-left transition-colors';
    if (!answered) return `${base} border-navy-100 bg-white hover:border-accent-400 hover:bg-accent-50`;
    if (block.options[index]?.isCorrect) return `${base} border-emerald-500 bg-emerald-50`;
    if (index === chosen) return `${base} border-rose-400 bg-rose-50`;
    return `${base} border-navy-100 bg-white opacity-60`;
  }

  return (
    <div className="space-y-4" data-block-status={answered ? (picked?.isCorrect ? 'right' : 'wrong') : 'idle'}>
      <div className="rounded-2xl bg-navy-900 p-4 text-white">
        <p className="text-sm font-semibold text-accent-300"><span aria-hidden="true">🎬 </span>Ce ai face?</p>
        <p className="mt-1 text-lg leading-relaxed">{block.situation}</p>
      </div>

      <ul className="space-y-2">
        {block.options.map((option, index) => (
          <li key={index}>
            <button type="button" onClick={() => choose(index)} disabled={answered} className={`${optionClass(index)} disabled:cursor-default`}
              data-choice={index} aria-pressed={chosen === index}>
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-navy-100 text-sm font-bold text-navy-800" aria-hidden="true">
                {answered && option.isCorrect ? '✓' : answered && index === chosen ? '✗' : LETTERS[index]}
              </span>
              <span className="pt-0.5 text-navy-900">{option.text}</span>
            </button>
          </li>
        ))}
      </ul>

      <div aria-live="polite">
        {picked && (
          <div className={`space-y-2 rounded-2xl border p-4 motion-safe:animate-pop ${picked.isCorrect ? 'border-emerald-200 bg-emerald-50' : 'border-rose-200 bg-rose-50'}`} role="status">
            <p className={`font-bold ${picked.isCorrect ? 'text-emerald-900' : 'text-rose-900'}`}>
              {picked.isCorrect ? '✅ Bună alegere!' : '❌ Nu e cea mai bună alegere.'}
            </p>
            <p className="text-navy-900">{picked.feedback}</p>
            {!picked.isCorrect && best >= 0 && (
              <p className="text-navy-900">
                <strong>Varianta bună:</strong> {block.options[best]?.text}. {block.options[best]?.feedback}
              </p>
            )}
            <p className="border-t border-navy-900/10 pt-2 text-navy-800"><strong>De ce?</strong> {block.explanation}</p>
          </div>
        )}
      </div>
    </div>
  );
}

export const choiceBlock: BlockDefinition<ChoiceBlockData> = {
  type: 'choice',
  label: 'Mini-scenariu',
  icon: '🎬',
  description: 'Un „Ce ai face?” în lecție, fără cronometru: o situație, 2–4 variante și consecința fiecăreia.',
  interactive: INTERACTIVE_TYPES.choice,
  fields: [
    { key: 'situation', label: 'Situația', type: 'textarea', required: true },
    {
      key: 'options', label: 'Variantele', type: 'list', required: true, min: 2, max: 4, itemLabel: 'o variantă',
      itemFields: [
        { key: 'text', label: 'Ce ar face utilizatorul', type: 'text', required: true },
        { key: 'isCorrect', label: 'Aceasta e varianta bună', type: 'boolean' },
        { key: 'feedback', label: 'Consecința', type: 'textarea', required: true },
      ],
    },
    { key: 'explanation', label: 'De ce? (explicația de la final)', type: 'textarea', required: true },
  ],
  empty: () => ({
    type: 'choice', situation: '', explanation: '',
    options: [{ text: '', isCorrect: true, feedback: '' }, { text: '', isCorrect: false, feedback: '' }],
  }),
  validate: (block) => [
    ...requireText(block.situation, 'Situația'),
    ...requireText(block.explanation, 'De ce?'),
    ...(block.options.length >= 2 && block.options.length <= 4 ? [] : ['Pune între 2 și 4 variante.']),
    ...(block.options.every((option) => option.text.trim() && option.feedback.trim()) ? [] : ['Completează textul și consecința fiecărei variante.']),
    ...(block.options.filter((option) => option.isCorrect).length === 1 ? [] : ['Bifează exact o variantă bună.']),
  ],
  Component: ChoiceBlockView,
};
