import { useState } from 'react';
import { INTERACTIVE_TYPES } from '../interactive';
import type { SortBlock as SortBlockData } from '../../types';
import { shuffle } from '../../utils/random';
import type { BlockDefinition, BlockProps } from '../types';
import { requireText } from '../types';

const SHOW_ANSWER_AFTER = 2;
const BIN_STYLES = [
  { box: 'border-sky-300 bg-sky-50/60', title: 'text-sky-900', active: 'border-sky-500 bg-sky-100 ring-2 ring-sky-300' },
  { box: 'border-violet-300 bg-violet-50/60', title: 'text-violet-900', active: 'border-violet-500 bg-violet-100 ring-2 ring-violet-300' },
  { box: 'border-amber-300 bg-amber-50/60', title: 'text-amber-900', active: 'border-amber-500 bg-amber-100 ring-2 ring-amber-300' },
];

type Status = 'playing' | 'checked' | 'solved' | 'revealed';

function SortBlockView({ block, onDone }: BlockProps<SortBlockData>) {
  const [order] = useState(() => shuffle(block.items.map((_, i) => i)));
  /** Unde a pus utilizatorul fiecare cartonaș (indexul coșului); lipsă = încă nesortat. */
  const [placed, setPlaced] = useState<Record<number, number>>({});
  const [locked, setLocked] = useState<number[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [status, setStatus] = useState<Status>('playing');
  const [wrongChecks, setWrongChecks] = useState(0);
  const [shakeKey, setShakeKey] = useState(0);
  const finished = status === 'solved' || status === 'revealed';
  const pool = order.filter((item) => placed[item] === undefined);

  function pick(item: number) {
    if (finished || locked.includes(item)) return;
    if (placed[item] !== undefined) {
      // Un cartonaș pus deja se întoarce în teanc și rămâne ales, ca să fie mutat în alt coș.
      setPlaced((current) => { const next = { ...current }; delete next[item]; return next; });
      setSelected(item);
    } else {
      setSelected((current) => (current === item ? null : item));
    }
    setStatus('playing');
  }

  function drop(bin: number) {
    if (selected === null || finished) return;
    setPlaced((current) => ({ ...current, [selected]: bin }));
    setSelected(null);
    setStatus('playing');
  }

  function check() {
    const right = block.items.map((_, i) => i).filter((i) => placed[i] === block.items[i]?.bin);
    setLocked(right);
    if (right.length === block.items.length) {
      setStatus('solved');
      onDone();
      return;
    }
    setPlaced(Object.fromEntries(right.map((i) => [i, block.items[i]?.bin ?? 0])));
    setSelected(null);
    setStatus('checked');
    setWrongChecks((n) => n + 1);
    setShakeKey((n) => n + 1);
  }

  function reveal() {
    const all = block.items.map((_, i) => i);
    setPlaced(Object.fromEntries(all.map((i) => [i, block.items[i]?.bin ?? 0])));
    setLocked(all);
    setSelected(null);
    setStatus('revealed');
    onDone();
  }

  const card = 'rounded-xl border-2 px-3 py-2 text-left text-sm font-medium text-navy-900 transition-colors';

  return (
    <div className="space-y-4" data-block-status={status}>
      <p className="font-semibold text-navy-900">{block.instruction}</p>

      {pool.length > 0 && !finished && (
        <div className="rounded-2xl border border-dashed border-navy-200 bg-white p-3">
          <p className="mb-2 text-sm text-navy-700">
            {selected === null ? 'Atinge un cartonaș, apoi coșul în care îl pui.' : 'Acum atinge coșul potrivit.'}
          </p>
          <ul className="flex flex-wrap gap-2" aria-label="Cartonașe de sortat">
            {pool.map((item) => (
              <li key={item}>
                <button type="button" onClick={() => pick(item)} aria-pressed={selected === item} data-sort-item={item}
                  className={`${card} ${selected === item ? 'border-accent-600 bg-accent-100 shadow-md ring-2 ring-accent-300' : 'border-navy-100 bg-white hover:border-navy-300'}`}>
                  {block.items[item]?.text}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div key={shakeKey} className={`grid gap-3 ${block.bins.length === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'} ${shakeKey > 0 && status === 'checked' ? 'motion-safe:animate-shake' : ''}`}>
        {block.bins.map((bin, binIndex) => {
          const style = BIN_STYLES[binIndex % BIN_STYLES.length]!;
          const items = order.filter((item) => placed[item] === binIndex);
          const canDrop = selected !== null && !finished;
          return (
            <section key={binIndex} aria-label={`Coșul „${bin}”`} className={`flex min-h-24 flex-col rounded-2xl border-2 p-3 ${canDrop ? style.active : style.box}`}>
              <button type="button" onClick={() => drop(binIndex)} disabled={!canDrop} data-sort-bin={binIndex}
                aria-label={canDrop ? `Pune „${block.items[selected!]?.text}” în „${bin}”` : bin}
                className={`mb-2 rounded-lg px-2 py-1.5 text-left font-bold ${style.title} ${canDrop ? 'bg-white/70 hover:bg-white' : ''} disabled:cursor-default`}>
                {bin}{canDrop && <span className="ml-2 inline-block rounded-full bg-white px-2 py-0.5 align-middle text-xs font-bold shadow-sm" aria-hidden="true">Pune aici</span>}
              </button>
              <ul className="flex flex-wrap gap-2">
                {items.map((item) => {
                  const isLocked = locked.includes(item);
                  return (
                    <li key={item}>
                      <button type="button" onClick={() => pick(item)} disabled={finished || isLocked} data-sort-placed={item}
                        aria-label={`${block.items[item]?.text}${isLocked ? ' (corect)' : ' — atinge ca să-l muți'}`}
                        className={`${card} ${isLocked ? 'border-emerald-500 bg-emerald-50' : 'border-navy-200 bg-white hover:border-navy-400'} disabled:cursor-default`}>
                        {isLocked && <span aria-hidden="true">✓ </span>}{block.items[item]?.text}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>

      <div aria-live="polite">
        {status === 'checked' && (
          <p className="font-semibold text-rose-800" role="status">
            {locked.length} din {block.items.length} cartonașe sunt la locul lor. Celelalte s-au întors în teanc: încearcă din nou.
          </p>
        )}
        {finished && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 motion-safe:animate-pop" role="status">
            <p className="font-bold text-emerald-900">
              {status === 'solved' ? '✅ Corect! Toate cartonașele sunt în coșul potrivit.' : '📋 Așa se sortează corect.'}
            </p>
            <p className="mt-1 text-navy-800">{block.explanation}</p>
          </div>
        )}
      </div>

      {!finished && (
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={check} disabled={pool.length > 0}
            className="rounded-xl bg-accent-700 px-5 py-2.5 font-semibold text-white hover:bg-accent-600 disabled:cursor-not-allowed disabled:opacity-50">
            Verifică
          </button>
          {wrongChecks >= SHOW_ANSWER_AFTER && (
            <button type="button" onClick={reveal} className="rounded-xl border border-navy-200 bg-white px-5 py-2.5 font-semibold text-navy-800 hover:bg-navy-50">
              Arată sortarea corectă
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export const sortBlock: BlockDefinition<SortBlockData> = {
  type: 'sort',
  label: 'Sortează în categorii',
  icon: '🗂️',
  description: 'Utilizatorul pune cartonașele în 2–3 coșuri (ex. „Iau în rucsac” / „Nu iau”).',
  interactive: INTERACTIVE_TYPES.sort,
  fields: [
    { key: 'instruction', label: 'Cerința', type: 'text', required: true },
    { key: 'bins', label: 'Coșurile', type: 'stringList', required: true, min: 2, max: 3, help: 'Ex. „Sigur” / „Periculos”.' },
    {
      key: 'items', label: 'Cartonașele', type: 'list', required: true, min: 4, max: 10, itemLabel: 'un cartonaș',
      help: 'Platforma le amestecă automat.',
      itemFields: [
        { key: 'text', label: 'Textul cartonașului', type: 'text', required: true },
        { key: 'bin', label: 'Coșul corect', type: 'optionIndex', optionsFrom: 'bins', required: true },
      ],
    },
    { key: 'explanation', label: 'Explicația de la final', type: 'textarea', required: true },
  ],
  empty: () => ({
    type: 'sort', instruction: '', explanation: '', bins: ['', ''],
    items: [{ text: '', bin: 0 }, { text: '', bin: 1 }, { text: '', bin: 0 }, { text: '', bin: 1 }],
  }),
  validate: (block) => [
    ...requireText(block.instruction, 'Cerința'),
    ...requireText(block.explanation, 'Explicația'),
    ...(block.bins.length >= 2 && block.bins.length <= 3 ? [] : ['Pune 2 sau 3 coșuri.']),
    ...(block.bins.every((bin) => bin.trim()) ? [] : ['Completează numele fiecărui coș.']),
    ...(block.items.length >= 4 && block.items.length <= 10 ? [] : ['Pune între 4 și 10 cartonașe.']),
    ...(block.items.every((item) => item.text.trim()) ? [] : ['Completează textul fiecărui cartonaș.']),
    ...(block.items.every((item) => item.bin >= 0 && item.bin < block.bins.length) ? [] : ['Un cartonaș are un coș care nu există.']),
    ...(block.bins.every((_, bin) => block.items.some((item) => item.bin === bin)) ? [] : ['Fiecare coș trebuie să primească cel puțin un cartonaș.']),
  ],
  Component: SortBlockView,
};
