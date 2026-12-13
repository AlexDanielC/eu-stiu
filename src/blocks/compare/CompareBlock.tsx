import { useId, useRef, useState, type PointerEvent } from 'react';
import { INTERACTIVE_TYPES } from '../interactive';
import type { CompareBlock as CompareBlockData } from '../../types';
import { assetUrl } from '../../utils/assets';
import type { BlockDefinition, BlockProps } from '../types';
import { requireText } from '../types';

/**
 * „Înainte / după”: imaginea „după” stă dedesubt, iar „înainte” deasupra, tăiată până la glisor.
 * Glisorul se trage direct pe imagine (mouse sau deget) sau se mută cu săgețile, din bara de sub imagine.
 */
function CompareBlockView({ block }: BlockProps<CompareBlockData>) {
  const [position, setPosition] = useState(50);
  const frame = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const sliderId = useId();

  function moveTo(clientX: number) {
    const rect = frame.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    setPosition(Math.min(100, Math.max(0, ((clientX - rect.left) / rect.width) * 100)));
  }

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    dragging.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    moveTo(event.clientX);
  }

  return (
    <figure className="space-y-3">
      {block.title && <h3 className="font-bold text-navy-900">{block.title}</h3>}
      <div
        ref={frame}
        className="relative cursor-ew-resize touch-pan-y select-none overflow-hidden rounded-2xl border border-navy-100 bg-navy-50"
        onPointerDown={onPointerDown}
        onPointerMove={(event) => { if (dragging.current) moveTo(event.clientX); }}
        onPointerUp={() => { dragging.current = false; }}
        onPointerCancel={() => { dragging.current = false; }}
        data-compare-position={Math.round(position)}
      >
        <img src={assetUrl(block.after)} alt={block.afterAlt} className="block w-full" draggable={false} loading="lazy" />
        <img src={assetUrl(block.before)} alt={block.beforeAlt} draggable={false} loading="lazy"
          className="absolute inset-0 h-full w-full object-cover"
          style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }} />
        <span className="pointer-events-none absolute inset-y-0 w-1 -translate-x-1/2 bg-white shadow-[0_0_0_1px_rgba(11,34,61,0.25)]" style={{ left: `${position}%` }} aria-hidden="true">
          <span className="absolute top-1/2 left-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-sm font-bold text-navy-900 shadow-lg">
            ◀▶
          </span>
        </span>
        <span className="pointer-events-none absolute top-3 left-3 rounded-full bg-navy-900/85 px-3 py-1 text-sm font-semibold text-white">{block.beforeLabel}</span>
        <span className="pointer-events-none absolute top-3 right-3 rounded-full bg-emerald-700/90 px-3 py-1 text-sm font-semibold text-white">{block.afterLabel}</span>
      </div>
      <div className="flex items-center gap-3 text-sm text-navy-700">
        <label htmlFor={sliderId} className="shrink-0 font-semibold">{block.beforeLabel}</label>
        <input id={sliderId} type="range" min={0} max={100} step={1} value={Math.round(position)}
          onChange={(event) => setPosition(Number(event.target.value))}
          aria-valuetext={`${Math.round(position)}% ${block.beforeLabel}, ${100 - Math.round(position)}% ${block.afterLabel}`}
          aria-label={`Glisor între „${block.beforeLabel}” și „${block.afterLabel}”`}
          className="h-6 flex-1 cursor-pointer accent-accent-600" />
        <span className="shrink-0 font-semibold">{block.afterLabel}</span>
      </div>
      <figcaption className="text-navy-800">{block.caption}</figcaption>
    </figure>
  );
}

export const compareBlock: BlockDefinition<CompareBlockData> = {
  type: 'compare',
  label: 'Înainte / după',
  icon: '↔️',
  description: 'Două imagini suprapuse, cu un glisor (ex. o cameră înainte și după amenajarea antiseismică).',
  interactive: INTERACTIVE_TYPES.compare,
  fields: [
    { key: 'title', label: 'Titlul', type: 'text' },
    { key: 'before', label: 'Imaginea „înainte”', type: 'image', required: true, help: 'Cele două imagini trebuie să aibă aceeași formă (aceleași proporții).' },
    { key: 'beforeAlt', label: 'Descrierea imaginii „înainte”', type: 'text', required: true },
    { key: 'beforeLabel', label: 'Eticheta „înainte”', type: 'text', required: true, help: 'Ex. „Înainte” sau „Periculos”.' },
    { key: 'after', label: 'Imaginea „după”', type: 'image', required: true },
    { key: 'afterAlt', label: 'Descrierea imaginii „după”', type: 'text', required: true },
    { key: 'afterLabel', label: 'Eticheta „după”', type: 'text', required: true, help: 'Ex. „După” sau „Sigur”.' },
    { key: 'caption', label: 'Ce să observe utilizatorul', type: 'textarea', required: true },
  ],
  empty: () => ({
    type: 'compare', title: '', before: '', beforeAlt: '', beforeLabel: 'Înainte', after: '', afterAlt: '', afterLabel: 'După', caption: '',
  }),
  validate: (block) => [
    ...requireText(block.before, 'Imaginea „înainte”'),
    ...requireText(block.beforeAlt, 'Descrierea imaginii „înainte”'),
    ...requireText(block.beforeLabel, 'Eticheta „înainte”'),
    ...requireText(block.after, 'Imaginea „după”'),
    ...requireText(block.afterAlt, 'Descrierea imaginii „după”'),
    ...requireText(block.afterLabel, 'Eticheta „după”'),
    ...requireText(block.caption, 'Ce să observe utilizatorul'),
  ],
  Component: CompareBlockView,
};
