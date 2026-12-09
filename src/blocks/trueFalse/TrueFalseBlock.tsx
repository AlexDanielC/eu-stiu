import { INTERACTIVE_TYPES } from '../interactive';
import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import type { TrueFalseBlock as TrueFalseBlockData } from '../../types';
import type { BlockDefinition, BlockProps } from '../types';
import { requireText } from '../types';

/** Distanța minimă de glisare (px) care contează ca răspuns. */
const SWIPE_THRESHOLD = 90;
/** Cât de aproape de marginea chenarului (px) trebuie să ajungă mouse-ul / degetul ca să conteze ca răspuns. */
const EDGE_MARGIN = 6;
/** Sub această distanță (px), atingerea marginii nu contează (evită răspunsuri din greșeală). */
const MIN_DRAG_AT_EDGE = 30;

interface Drag { x: number; y: number; id: number; limit: number; left: number; right: number }

function TrueFalseBlockView({ block, onDone }: BlockProps<TrueFalseBlockData>) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<boolean[]>([]);
  const [dragX, setDragX] = useState(0);
  const [leaving, setLeaving] = useState<'left' | 'right' | null>(null);
  const [dragging, setDragging] = useState(false);
  const start = useRef<Drag | null>(null);

  const card = block.cards[index];
  const answered = answers.length > index;
  const finished = answers.length === block.cards.length;
  const correctCount = answers.filter((answer, i) => answer === block.cards[i]?.isTrue).length;
  // Mișcarea animată doar: (1) la revenirea după o glisare scurtă, neterminată, (2) la plecarea cartonașului
  // („Următorul cartonaș”). După răspuns, cartonașul apare direct în chenar — fără nicio animație.
  const animateMove = leaving !== null || (!dragging && !answered);

  function answer(value: boolean) {
    if (answered || !card) return;
    const next = [...answers, value];
    setAnswers(next);
    setDragX(0);
    if (next.length === block.cards.length) onDone();
  }

  function goNext() {
    setLeaving(answers[index] ? 'right' : 'left');
    window.setTimeout(() => {
      setLeaving(null);
      setIndex((i) => i + 1);
    }, 220);
  }

  function restart() {
    setIndex(0);
    setAnswers([]);
  }

  // ——— Glisare (deget sau mouse) ———
  // Răspunsul se dă DIRECT când cartonașul ajunge cu marginea la marginea chenarului (nu mai e nevoie
  // să eliberezi butonul). Cartonașul nu poate ieși din chenar, iar orice întrerupere îl readuce la loc.
  function stopDrag() {
    start.current = null;
    setDragging(false);
  }
  function onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (answered || event.button > 0) return;
    const card = event.currentTarget;
    const frame = card.parentElement?.parentElement?.getBoundingClientRect() ?? card.getBoundingClientRect();
    const rect = card.getBoundingClientRect();
    // cât poate merge cartonașul până atinge marginea chenarului (cel puțin SWIPE_THRESHOLD)
    const limit = Math.max(SWIPE_THRESHOLD, Math.min(rect.left - frame.left, frame.right - rect.right) + rect.width * 0.25);
    start.current = { x: event.clientX, y: event.clientY, id: event.pointerId, limit, left: frame.left, right: frame.right };
    card.setPointerCapture(event.pointerId);
    setDragging(true);
  }
  function onPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = start.current;
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const atEdge = event.clientX <= drag.left + EDGE_MARGIN || event.clientX >= drag.right - EDGE_MARGIN;
    if (Math.abs(dx) >= drag.limit || (atEdge && Math.abs(dx) >= MIN_DRAG_AT_EDGE)) {
      stopDrag();
      if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
      answer(dx > 0);
      return;
    }
    setDragX(dx);
  }
  /** Eliberare: o glisare hotărâtă (≥ SWIPE_THRESHOLD) contează ca răspuns; altfel cartonașul revine la loc. */
  function onPointerUp() {
    if (!start.current) return;
    stopDrag();
    if (Math.abs(dragX) >= SWIPE_THRESHOLD) answer(dragX > 0);
    else setDragX(0);
  }
  /** Întrerupere (mouse ieșit din fereastră, derulare pe telefon, schimbare de tab): cartonașul revine la loc. */
  function cancelDrag() {
    if (!start.current) return;
    stopDrag();
    setDragX(0);
  }

  return (
    <div className="space-y-4 overflow-x-clip" data-block-status={finished ? 'finished' : 'playing'}>
      <p className="font-semibold text-navy-900">{block.instruction}</p>

      {index < block.cards.length && card ? (
        <>
          <div className="flex items-center justify-between text-sm text-navy-700">
            <span>Cartonașul {index + 1} din {block.cards.length}</span>
            {!answered && <span className="hidden sm:inline">Glisează sau folosește butoanele</span>}
          </div>

          <div className="relative">
            {/* cartonașele care urmează, ca un teanc */}
            {block.cards.length - index > 1 && (
              <div className="absolute inset-x-3 -bottom-2 h-full rounded-2xl border border-navy-100 bg-white shadow-sm" aria-hidden="true" />
            )}
            <div
              key={index}
              role="group"
              aria-label={`Afirmația ${index + 1}`}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={cancelDrag}
              onLostPointerCapture={cancelDrag}
              data-card={index}
              className={`relative min-h-40 select-none rounded-2xl border-2 bg-white p-5 shadow-md ${answered ? cardResultClass(answers[index] === card.isTrue) : 'cursor-grab touch-pan-y border-navy-100 active:cursor-grabbing'} ${animateMove ? 'motion-safe:transition-transform motion-safe:duration-200' : ''}`}
              style={{
                transform: leaving
                  ? `translateX(${leaving === 'right' ? 120 : -120}%) rotate(${leaving === 'right' ? 12 : -12}deg)`
                  : `translateX(${dragX}px) rotate(${dragX / 20}deg)`,
              }}
            >
              {!answered && dragX !== 0 && (
                <span
                  className={`absolute top-3 rounded-lg border-2 px-2 py-0.5 text-sm font-extrabold ${dragX > 0 ? 'right-3 border-emerald-500 text-emerald-700' : 'left-3 border-rose-500 text-rose-700'}`}
                  style={{ opacity: Math.min(1, Math.abs(dragX) / (start.current?.limit ?? SWIPE_THRESHOLD)) }}
                  aria-hidden="true"
                >
                  {dragX > 0 ? 'ADEVĂRAT' : 'FALS'}
                </span>
              )}
              <p className="pt-6 text-center text-lg font-semibold leading-relaxed text-navy-900">„{card.statement}”</p>

              {answered && (
                <div className="mt-4 border-t border-navy-100 pt-3" role="status">
                  <p className={`font-bold ${answers[index] === card.isTrue ? 'text-emerald-800' : 'text-rose-800'}`}>
                    {answers[index] === card.isTrue ? '✅ Corect!' : '❌ Greșit.'} Afirmația este {card.isTrue ? 'adevărată' : 'falsă'}.
                  </p>
                  <p className="mt-1 text-navy-800">{card.explanation}</p>
                </div>
              )}
            </div>
          </div>

          {!answered ? (
            <div className="grid grid-cols-2 gap-3">
              <button type="button" onClick={() => answer(false)} className="rounded-xl border-2 border-rose-300 bg-white px-4 py-3 font-bold text-rose-800 hover:bg-rose-50">
                ← ✗ Fals
              </button>
              <button type="button" onClick={() => answer(true)} className="rounded-xl border-2 border-emerald-300 bg-white px-4 py-3 font-bold text-emerald-800 hover:bg-emerald-50">
                ✓ Adevărat →
              </button>
            </div>
          ) : (
            index < block.cards.length - 1 ? (
              <button type="button" onClick={goNext} className="w-full rounded-xl bg-navy-900 px-4 py-3 font-semibold text-white hover:bg-navy-700">
                Următorul cartonaș →
              </button>
            ) : (
              <button type="button" onClick={() => setIndex(block.cards.length)} className="w-full rounded-xl bg-navy-900 px-4 py-3 font-semibold text-white hover:bg-navy-700">
                Vezi rezultatul →
              </button>
            )
          )}
        </>
      ) : (
        <div className="rounded-2xl border border-navy-100 bg-navy-50 p-5 text-center motion-safe:animate-pop" role="status">
          <p className="text-3xl" aria-hidden="true">{correctCount === block.cards.length ? '🏆' : '🃏'}</p>
          <p className="mt-2 text-xl font-bold text-navy-900">{correctCount} din {block.cards.length} corecte</p>
          <button type="button" onClick={restart} className="mt-3 rounded-xl border border-navy-200 bg-white px-4 py-2 font-semibold text-navy-800 hover:bg-navy-50">
            Încearcă din nou
          </button>
        </div>
      )}
    </div>
  );
}

function cardResultClass(correct: boolean): string {
  // după răspuns cartonașul apare direct, fără animații (cerința autorului)
  return correct ? 'border-emerald-400' : 'border-rose-400';
}

export const trueFalseBlock: BlockDefinition<TrueFalseBlockData> = {
  type: 'trueFalse',
  label: 'Adevărat / Fals',
  icon: '🃏',
  description: 'Cartonașe cu afirmații: utilizatorul glisează dreapta (Adevărat) sau stânga (Fals).',
  interactive: INTERACTIVE_TYPES.trueFalse,
  fields: [
    { key: 'instruction', label: 'Cerința', type: 'text', required: true },
    {
      key: 'cards', label: 'Cartonașe', type: 'list', required: true, min: 2, itemLabel: 'un cartonaș',
      itemFields: [
        { key: 'statement', label: 'Afirmația', type: 'textarea', required: true },
        { key: 'isTrue', label: 'Este adevărată?', type: 'boolean', required: true },
        { key: 'explanation', label: 'Explicația', type: 'textarea', required: true },
      ],
    },
  ],
  empty: () => ({
    type: 'trueFalse',
    instruction: 'Glisează la dreapta dacă e adevărat, la stânga dacă e fals.',
    cards: [{ statement: '', isTrue: true, explanation: '' }, { statement: '', isTrue: false, explanation: '' }],
  }),
  validate: (block) => [
    ...requireText(block.instruction, 'Cerința'),
    ...(block.cards.length >= 2 ? [] : ['Adaugă cel puțin 2 cartonașe.']),
    ...block.cards.flatMap((c, i) => [...requireText(c.statement, `Afirmația ${i + 1}`), ...requireText(c.explanation, `Explicația ${i + 1}`)]),
  ],
  Component: TrueFalseBlockView,
};
