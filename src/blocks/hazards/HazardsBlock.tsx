import { INTERACTIVE_TYPES } from '../interactive';
import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import type { HazardsBlock as HazardsBlockData } from '../../types';
import { assetUrl } from '../../utils/assets';
import type { BlockDefinition, BlockProps } from '../types';
import { requirePercent, requireText } from '../types';

const SHOW_ANSWERS_AFTER_MISSES = 3;
const KEY_STEP = 4; // cât se mută ținta la o apăsare de săgeată (procente)
/** Îndemnul de pe imagine dispare singur după atâtea milisecunde. */
const PROMPT_MS = 3000;
/**
 * Zona de atingere e mai mare decât cercul desenat: degetul nu nimerește exact (cerința autorului, 10.12.2026).
 * Pe ecran tactil: de 1,4 ori raza și cel puțin 28 px; cu mouse-ul: de 1,15 ori și cel puțin 18 px.
 */
const HIT = { touch: { scale: 1.4, minPx: 28 }, mouse: { scale: 1.15, minPx: 18 } };

interface Miss { x: number; y: number; key: number }

function HazardsBlockView({ block, onDone }: BlockProps<HazardsBlockData>) {
  const areaRef = useRef<HTMLDivElement>(null);
  const [found, setFound] = useState<number[]>([]);
  const [misses, setMisses] = useState(0);
  const [miss, setMiss] = useState<Miss | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [cursor, setCursor] = useState({ x: 50, y: 50 });
  const [keyboard, setKeyboard] = useState(false);
  // Îndemnul de jos de pe imagine („Atinge pericolele”) dispare după câteva secunde sau la prima interacțiune.
  const [started, setStarted] = useState(false);
  const [touch] = useState(() => window.matchMedia?.('(pointer: coarse)').matches ?? false);
  const verb = touch ? 'Atinge' : 'Dă click pe';

  useEffect(() => {
    if (started) return undefined;
    const timer = window.setTimeout(() => setStarted(true), PROMPT_MS);
    return () => window.clearTimeout(timer);
  }, [started]);

  const total = block.hazards.length;
  const finished = found.length === total || revealed;

  /** Cel mai apropiat pericol negăsit din zona (mărită) de atingere; -1 = niciunul. */
  function hazardAt(xPct: number, yPct: number): number {
    const area = areaRef.current;
    if (!area) return -1;
    const { width, height } = area.getBoundingClientRect();
    const { scale, minPx } = touch ? HIT.touch : HIT.mouse;
    let hit = -1;
    let best = Infinity;
    block.hazards.forEach((hazard, index) => {
      if (found.includes(index)) return;
      const distance = Math.hypot(((xPct - hazard.x) / 100) * width, ((yPct - hazard.y) / 100) * height);
      if (distance <= Math.max((hazard.r / 100) * width * scale, minPx) && distance < best) {
        hit = index;
        best = distance;
      }
    });
    return hit;
  }

  function tap(xPct: number, yPct: number) {
    if (finished) return;
    const hit = hazardAt(xPct, yPct);
    if (hit === -1) {
      setMisses((n) => n + 1);
      setMiss({ x: xPct, y: yPct, key: Date.now() });
      return;
    }
    const next = [...found, hit];
    setFound(next);
    setMiss(null);
    if (next.length === total) onDone();
  }

  function onClick(event: MouseEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const xPct = ((event.clientX - rect.left) / rect.width) * 100;
    const yPct = ((event.clientY - rect.top) / rect.height) * 100;
    setKeyboard(false);
    // Cât timp se vede îndemnul, o atingere pe lângă un pericol doar îl închide (nu e o încercare greșită).
    if (!started) {
      setStarted(true);
      if (hazardAt(xPct, yPct) === -1) return;
    }
    tap(xPct, yPct);
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-KEY_STEP, 0], ArrowRight: [KEY_STEP, 0], ArrowUp: [0, -KEY_STEP], ArrowDown: [0, KEY_STEP],
    };
    const delta = moves[event.key];
    if (delta) {
      event.preventDefault();
      setStarted(true);
      setKeyboard(true);
      setCursor((c) => ({ x: clamp(c.x + delta[0]), y: clamp(c.y + delta[1]) }));
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      setStarted(true);
      setKeyboard(true);
      tap(cursor.x, cursor.y);
    }
  }

  function reveal() {
    setRevealed(true);
    onDone();
  }

  const shown = revealed ? block.hazards.map((_, i) => i) : found;
  const latest = found[found.length - 1];

  return (
    <div className="space-y-4" data-block-status={finished ? 'finished' : 'playing'}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-semibold text-navy-900">{block.instruction}</p>
          <p className="mt-1 text-sm text-navy-700">
            <span aria-hidden="true">👆 </span>{verb} obiectele din imagine care ți se par periculoase.
          </p>
        </div>
        <p className="rounded-full bg-navy-900 px-3 py-1 text-sm font-bold text-white tabular-nums" aria-live="polite" data-testid="hazard-counter">
          {found.length} din {total} găsite
        </p>
      </div>

      <div
        ref={areaRef}
        role="application"
        tabIndex={0}
        aria-label={`${block.imageAlt}. Caută pericolele: atinge imaginea sau mută ținta cu săgețile și apasă Enter.`}
        onClick={onClick}
        onKeyDown={onKeyDown}
        onBlur={() => setKeyboard(false)}
        className={`relative mx-auto w-fit max-w-full overflow-hidden rounded-2xl border-2 border-navy-100 bg-white ${finished ? '' : 'cursor-crosshair'}`}
        data-testid="hazard-area"
      >
        <img src={assetUrl(block.image)} alt="" className="block max-h-[70vh] w-auto max-w-full select-none" draggable={false} />

        {/* Îndemn („push to action”), jos pe imagine ca să nu acopere pericolele; dispare singur după câteva secunde */}
        {!started && !finished && (
          <span className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center px-3 motion-safe:animate-rise" data-testid="hazard-prompt" aria-hidden="true">
            <span className="flex items-center gap-2 rounded-full bg-navy-900/90 px-4 py-2 text-sm font-bold text-white shadow-lg sm:text-base">
              <span className="text-xl motion-safe:animate-bounce">👆</span>
              {verb} pericolele din imagine
            </span>
          </span>
        )}

        {block.hazards.map((hazard, index) => {
          const isFound = found.includes(index);
          if (!isFound && !revealed) return null;
          return (
            <span
              key={index}
              data-hazard={index}
              className={`pointer-events-none absolute flex aspect-square -translate-x-1/2 -translate-y-1/2 items-start justify-end rounded-full border-4 motion-safe:animate-pop ${isFound ? 'border-emerald-500 bg-emerald-400/15' : 'border-dashed border-amber-500 bg-amber-300/20'}`}
              style={{ left: `${hazard.x}%`, top: `${hazard.y}%`, width: `${hazard.r * 2}%` }}
            >
              <span className={`-mr-2 -mt-2 flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold text-white ${isFound ? 'bg-emerald-600' : 'bg-amber-600'}`}>
                {shown.indexOf(index) + 1}
              </span>
            </span>
          );
        })}

        {miss && !finished && (
          <span
            key={miss.key}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg bg-navy-900 px-2 py-1 text-xs font-semibold text-white motion-safe:animate-shake"
            style={{ left: `${clamp(miss.x, 12, 88)}%`, top: `${miss.y}%` }}
            role="status"
          >
            Nu e aici 🙂
          </span>
        )}

        {keyboard && !finished && (
          <span
            className="pointer-events-none absolute h-8 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-accent-500"
            style={{ left: `${cursor.x}%`, top: `${cursor.y}%` }}
            aria-hidden="true"
          />
        )}
      </div>

      {!finished && misses >= SHOW_ANSWERS_AFTER_MISSES && (
        <button type="button" onClick={reveal} className="rounded-xl border border-navy-200 bg-white px-5 py-2.5 font-semibold text-navy-800 hover:bg-navy-50">
          Arată-mi pericolele
        </button>
      )}

      {shown.length > 0 && (
        <ol className="space-y-2">
          {shown.map((index, order) => {
            const hazard = block.hazards[index];
            if (!hazard) return null;
            const isFound = found.includes(index);
            return (
              <li
                key={index}
                className={`flex gap-3 rounded-xl border p-3 ${isFound ? 'border-emerald-200 bg-emerald-50' : 'border-amber-200 bg-amber-50'} ${index === latest && !revealed ? 'motion-safe:animate-rise' : ''}`}
              >
                <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${isFound ? 'bg-emerald-600' : 'bg-amber-600'}`}>
                  {order + 1}
                </span>
                <span>
                  <span className="block font-semibold text-navy-900">{hazard.title}</span>
                  <span className="text-sm text-navy-800">{hazard.explanation}</span>
                </span>
              </li>
            );
          })}
        </ol>
      )}

      {finished && (
        <p className="font-bold text-emerald-900 motion-safe:animate-pop" role="status">
          {revealed && found.length < total
            ? `Ai găsit ${found.length} din ${total}. Uită-te la cele marcate cu galben.`
            : '🎉 Bravo! Ai găsit toate pericolele.'}
        </p>
      )}
    </div>
  );
}

function clamp(value: number, min = 0, max = 100): number {
  return Math.min(max, Math.max(min, value));
}

export const hazardsBlock: BlockDefinition<HazardsBlockData> = {
  type: 'hazards',
  label: 'Găsește pericolele',
  icon: '🔍',
  description: 'O imagine în care utilizatorul caută și atinge pericolele.',
  interactive: INTERACTIVE_TYPES.hazards,
  fields: [
    { key: 'instruction', label: 'Cerința', type: 'text', required: true },
    { key: 'image', label: 'Imaginea', type: 'image', required: true },
    { key: 'imageAlt', label: 'Descrierea imaginii', type: 'text', required: true },
    {
      key: 'hazards', label: 'Pericolele', type: 'list', required: true, min: 1, itemLabel: 'un pericol',
      itemFields: [
        { key: 'x', label: 'Poziția pe imagine', type: 'imagePoint', required: true, help: 'Dă click pe imagine, pe pericol.', radiusKey: 'r' },
        { key: 'r', label: 'Mărimea zonei (% din lățime)', type: 'number', required: true, min: 2, max: 30 },
        { key: 'title', label: 'Pericolul', type: 'text', required: true },
        { key: 'explanation', label: 'De ce e periculos', type: 'textarea', required: true },
      ],
    },
  ],
  empty: () => ({ type: 'hazards', instruction: 'Atinge pe imagine toate pericolele pe care le vezi.', image: '', imageAlt: '', hazards: [] }),
  validate: (block) => [
    ...requireText(block.instruction, 'Cerința'),
    ...requireText(block.image, 'Imaginea'),
    ...requireText(block.imageAlt, 'Descrierea imaginii'),
    ...(block.hazards.length > 0 ? [] : ['Adaugă cel puțin un pericol.']),
    ...block.hazards.flatMap((h, i) => [
      ...requirePercent(h.x, `Pericolul ${i + 1}: x`), ...requirePercent(h.y, `Pericolul ${i + 1}: y`),
      ...(h.r > 0 && h.r <= 30 ? [] : [`Pericolul ${i + 1}: raza trebuie să fie între 0 și 30.`]),
      ...requireText(h.title, `Pericolul ${i + 1}: titlul`),
    ]),
  ],
  Component: HazardsBlockView,
};
