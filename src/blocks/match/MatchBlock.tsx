import { useState } from 'react';
import { INTERACTIVE_TYPES } from '../interactive';
import type { MatchBlock as MatchBlockData } from '../../types';
import { shuffle } from '../../utils/random';
import type { BlockDefinition, BlockProps } from '../types';
import { requireText } from '../types';

const SHOW_ANSWER_AFTER = 2;

/** Culorile perechilor (fiecare pereche are și un număr, ca să nu depindă doar de culoare). */
const PAIR_COLORS = [
  'border-sky-500 bg-sky-50',
  'border-violet-500 bg-violet-50',
  'border-amber-500 bg-amber-50',
  'border-teal-500 bg-teal-50',
  'border-pink-500 bg-pink-50',
  'border-lime-600 bg-lime-50',
];
const BADGE_COLORS = ['bg-sky-600', 'bg-violet-600', 'bg-amber-700', 'bg-teal-700', 'bg-pink-600', 'bg-lime-700'];

/** Ordinea din dreapta: amestecată, dar niciodată chiar cea corectă. */
function shuffledRight(count: number): number[] {
  const correct = Array.from({ length: count }, (_, i) => i);
  if (count < 2) return correct;
  let order = shuffle(correct);
  while (order.every((value, index) => value === index)) order = shuffle(correct);
  return order;
}

type Status = 'playing' | 'checked' | 'solved' | 'revealed';

function MatchBlockView({ block, onDone }: BlockProps<MatchBlockData>) {
  const [rightOrder] = useState(() => shuffledRight(block.pairs.length));
  /** Perechile alese: elementul din stânga → elementul din dreapta (indecși în `pairs`). */
  const [links, setLinks] = useState<Record<number, number>>({});
  /** Perechile verificate ca fiind corecte (nu se mai pot schimba). */
  const [locked, setLocked] = useState<number[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [status, setStatus] = useState<Status>('playing');
  const [wrongChecks, setWrongChecks] = useState(0);
  const [shakeKey, setShakeKey] = useState(0);
  const finished = status === 'solved' || status === 'revealed';
  const total = block.pairs.length;

  /** Numărul perechii (1, 2, …) în ordinea în care apar în stânga. */
  const pairNumber = (left: number) => left + 1;
  const leftOf = (right: number) => {
    const entry = Object.entries(links).find(([, r]) => r === right);
    return entry ? Number(entry[0]) : null;
  };

  function chooseLeft(left: number) {
    if (finished || locked.includes(left)) return;
    if (links[left] !== undefined) {
      // O pereche deja făcută se desface la atingere.
      setLinks((current) => { const next = { ...current }; delete next[left]; return next; });
      setSelected(left);
    } else {
      setSelected((current) => (current === left ? null : left));
    }
    setStatus('playing');
  }

  function chooseRight(right: number) {
    if (finished) return;
    const owner = leftOf(right);
    if (owner !== null && locked.includes(owner)) return;
    if (selected === null) {
      // Fără element ales în stânga: atingerea unei perechi din dreapta o desface.
      if (owner !== null) setLinks((current) => { const next = { ...current }; delete next[owner]; return next; });
      return;
    }
    setLinks((current) => {
      const next = { ...current };
      if (owner !== null) delete next[owner];
      next[selected] = right;
      return next;
    });
    setSelected(null);
    setStatus('playing');
  }

  function check() {
    const right = Object.entries(links).filter(([left, r]) => Number(left) === r).map(([left]) => Number(left));
    if (right.length === total) {
      setLocked(right);
      setStatus('solved');
      onDone();
      return;
    }
    // Perechile bune rămân; cele greșite se desfac.
    setLocked(right);
    setLinks(Object.fromEntries(right.map((left) => [left, left])));
    setStatus('checked');
    setWrongChecks((n) => n + 1);
    setShakeKey((n) => n + 1);
  }

  function reveal() {
    const all = block.pairs.map((_, i) => i);
    setLinks(Object.fromEntries(all.map((i) => [i, i])));
    setLocked(all);
    setSelected(null);
    setStatus('revealed');
    onDone();
  }

  const linkedCount = Object.keys(links).length;
  const baseItem = 'flex min-h-12 w-full items-center gap-2 rounded-xl border-2 px-3 py-2 text-left text-navy-900 transition-colors';

  function itemClass(left: number | null, isSelected: boolean) {
    if (isSelected) return `${baseItem} border-accent-600 bg-accent-100 shadow-md ring-2 ring-accent-300`;
    if (left === null) return `${baseItem} border-navy-100 bg-white hover:border-navy-300`;
    if (locked.includes(left)) return `${baseItem} border-emerald-500 bg-emerald-50`;
    return `${baseItem} ${PAIR_COLORS[left % PAIR_COLORS.length]}`;
  }

  function badge(left: number | null) {
    if (left === null) return <span className="h-6 w-6 shrink-0 rounded-full border-2 border-dashed border-navy-200" aria-hidden="true" />;
    const color = locked.includes(left) ? 'bg-emerald-600' : BADGE_COLORS[left % BADGE_COLORS.length];
    return (
      <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${color}`} aria-hidden="true">
        {locked.includes(left) ? '✓' : pairNumber(left)}
      </span>
    );
  }

  return (
    <div className="space-y-4" data-block-status={status}>
      <p className="font-semibold text-navy-900">{block.instruction}</p>
      {!finished && (
        <p className="text-sm text-navy-700">
          Atinge un element din stânga, apoi perechea lui din dreapta. Atinge o pereche ca s-o desfaci.
        </p>
      )}

      <div key={shakeKey} className={`grid grid-cols-2 gap-2 sm:gap-4 ${shakeKey > 0 && status === 'checked' ? 'motion-safe:animate-shake' : ''}`}>
        <ul className="space-y-2" aria-label="Elementele din stânga">
          {block.pairs.map((pair, left) => {
            const linked = links[left] !== undefined;
            return (
              <li key={left}>
                <button type="button" onClick={() => chooseLeft(left)} disabled={finished || locked.includes(left)}
                  aria-pressed={selected === left}
                  aria-label={`${pair.left}${linked ? `, legat de „${block.pairs[links[left] as number]?.right}”` : ''}`}
                  data-match-left={left}
                  className={`${itemClass(linked ? left : null, selected === left)} disabled:cursor-default`}>
                  {badge(linked ? left : null)}
                  <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{pair.left}</span>
                </button>
              </li>
            );
          })}
        </ul>
        <ul className="space-y-2" aria-label="Perechile din dreapta">
          {rightOrder.map((right) => {
            const owner = leftOf(right);
            return (
              <li key={right}>
                <button type="button" onClick={() => chooseRight(right)} disabled={finished || (owner !== null && locked.includes(owner))}
                  aria-label={`${block.pairs[right]?.right}${owner !== null ? `, legat de „${block.pairs[owner]?.left}”` : ''}`}
                  data-match-right={right}
                  className={`${itemClass(owner, false)} disabled:cursor-default`}>
                  {badge(owner)}
                  <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{block.pairs[right]?.right}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div aria-live="polite">
        {status === 'checked' && (
          <p className="font-semibold text-rose-800" role="status">
            {locked.length} din {total} perechi sunt corecte (cu verde). Celelalte s-au desfăcut: încearcă din nou.
          </p>
        )}
        {finished && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 motion-safe:animate-pop" role="status">
            <p className="font-bold text-emerald-900">
              {status === 'solved' ? '✅ Corect! Toate perechile sunt potrivite.' : '📋 Acestea sunt perechile corecte.'}
            </p>
            <p className="mt-1 text-navy-800">{block.explanation}</p>
          </div>
        )}
      </div>

      {!finished && (
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={check} disabled={linkedCount < total}
            className="rounded-xl bg-accent-700 px-5 py-2.5 font-semibold text-white hover:bg-accent-600 disabled:cursor-not-allowed disabled:opacity-50">
            Verifică perechile
          </button>
          {wrongChecks >= SHOW_ANSWER_AFTER && (
            <button type="button" onClick={reveal} className="rounded-xl border border-navy-200 bg-white px-5 py-2.5 font-semibold text-navy-800 hover:bg-navy-50">
              Arată perechile corecte
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export const matchBlock: BlockDefinition<MatchBlockData> = {
  type: 'match',
  label: 'Potrivește perechi',
  icon: '🔗',
  description: 'Utilizatorul leagă fiecare element din stânga de perechea lui din dreapta (amestecată).',
  interactive: INTERACTIVE_TYPES.match,
  fields: [
    { key: 'instruction', label: 'Cerința', type: 'text', required: true },
    {
      key: 'pairs', label: 'Perechile', type: 'list', required: true, min: 3, max: 6, itemLabel: 'o pereche',
      help: 'Scrie perechile corecte; platforma amestecă automat coloana din dreapta.',
      itemFields: [
        { key: 'left', label: 'Stânga', type: 'text', required: true },
        { key: 'right', label: 'Dreapta (perechea corectă)', type: 'text', required: true },
      ],
    },
    { key: 'explanation', label: 'Explicația de la final', type: 'textarea', required: true },
  ],
  empty: () => ({
    type: 'match', instruction: '', explanation: '',
    pairs: [{ left: '', right: '' }, { left: '', right: '' }, { left: '', right: '' }],
  }),
  validate: (block) => [
    ...requireText(block.instruction, 'Cerința'),
    ...requireText(block.explanation, 'Explicația'),
    ...(block.pairs.length >= 3 && block.pairs.length <= 6 ? [] : ['Pune între 3 și 6 perechi.']),
    ...(block.pairs.every((pair) => pair.left.trim() && pair.right.trim()) ? [] : ['Completează ambele părți ale fiecărei perechi.']),
    ...(new Set(block.pairs.map((pair) => pair.right.trim())).size === block.pairs.length ? [] : ['Două perechi au același text în dreapta.']),
    ...(new Set(block.pairs.map((pair) => pair.left.trim())).size === block.pairs.length ? [] : ['Două perechi au același text în stânga.']),
  ],
  Component: MatchBlockView,
};
