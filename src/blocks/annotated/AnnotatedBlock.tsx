import { INTERACTIVE_TYPES } from '../interactive';
import { useEffect, useState } from 'react';
import type { AnnotatedBlock as AnnotatedBlockData } from '../../types';
import { assetUrl } from '../../utils/assets';
import type { BlockDefinition, BlockProps } from '../types';
import { requirePercent, requireText } from '../types';

function AnnotatedBlockView({ block }: BlockProps<AnnotatedBlockData>) {
  const [open, setOpen] = useState<number | null>(null);
  const [seen, setSeen] = useState<number[]>([]);
  const point = open === null ? undefined : block.points[open];

  useEffect(() => {
    if (open === null) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  function toggle(index: number) {
    setOpen((current) => (current === index ? null : index));
    setSeen((list) => (list.includes(index) ? list : [...list, index]));
  }

  return (
    <div className="space-y-3">
      {block.title && <h3 className="text-xl font-bold text-navy-900">{block.title}</h3>}
      <p className="text-sm text-navy-700">
        Atinge punctele numerotate ca să afli ce înseamnă fiecare parte. ({seen.length} din {block.points.length} văzute)
      </p>

      <div className="rounded-2xl border-2 border-navy-100 bg-white">
       {/* imaginea are cel mult 70% din înălțimea ecranului; punctele se raportează la ea */}
       <div className="relative mx-auto w-fit">
        <img src={assetUrl(block.image)} alt={block.imageAlt} className="block max-h-[70vh] w-auto max-w-full rounded-2xl" loading="lazy" draggable={false} />

        {block.points.map((item, index) => {
          const active = open === index;
          return (
            <div key={index} className="absolute" style={{ left: `${item.x}%`, top: `${item.y}%` }}>
              <button
                type="button"
                onClick={() => toggle(index)}
                aria-expanded={active}
                aria-controls={`${block.id}-explicatie`}
                aria-label={`${index + 1}. ${item.title}`}
                data-point={index}
                className={`relative flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white text-sm font-bold shadow-lg transition ${active ? 'scale-110 bg-navy-900 text-white' : seen.includes(index) ? 'bg-emerald-600 text-white' : 'bg-accent-500 text-navy-950'}`}
              >
                {!seen.includes(index) && !active && (
                  <span className="absolute inset-0 rounded-full bg-accent-400 motion-safe:animate-ping" aria-hidden="true" />
                )}
                <span className="relative">{index + 1}</span>
              </button>

              {/* Pe ecrane mari, explicația apare lângă punct */}
              {active && (
                <div
                  onClick={() => setOpen(null)}
                  className={`absolute top-0 z-20 hidden w-64 -translate-y-1/2 cursor-pointer rounded-2xl border border-navy-100 bg-white p-4 shadow-xl sm:block motion-safe:animate-pop ${item.x > 55 ? 'right-7' : 'left-7'}`}
                  aria-hidden="true"
                >
                  <span className="absolute right-3 top-2 text-lg leading-none text-navy-500">×</span>
                  <p className="pr-4 font-bold text-navy-900">{item.title}</p>
                  <p className="mt-1 text-sm text-navy-800">{item.text}</p>
                </div>
              )}
            </div>
          );
        })}
       </div>
      </div>

      {/* Pe telefon (și pentru cititoarele de ecran), explicația apare într-un panou sub imagine */}
      <div id={`${block.id}-explicatie`} aria-live="polite" className="sm:sr-only">
        {point ? (
          <div className="rounded-2xl border border-navy-100 bg-white p-4 shadow-sm motion-safe:animate-rise" data-testid="annotation-panel">
            <p className="font-bold text-navy-900">
              <span className="mr-2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-navy-900 text-xs text-white">{(open ?? 0) + 1}</span>
              {point.title}
            </p>
            <p className="mt-1 text-navy-800">{point.text}</p>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export const annotatedBlock: BlockDefinition<AnnotatedBlockData> = {
  type: 'annotated',
  label: 'Imagine adnotată',
  icon: '🖼️',
  description: 'O imagine cu puncte numerotate; la atingere, fiecare punct își arată explicația.',
  interactive: INTERACTIVE_TYPES.annotated,
  fields: [
    { key: 'title', label: 'Titlu', type: 'text' },
    { key: 'image', label: 'Imaginea', type: 'image', required: true },
    { key: 'imageAlt', label: 'Descrierea imaginii', type: 'text', required: true },
    {
      key: 'points', label: 'Puncte', type: 'list', required: true, min: 1, itemLabel: 'un punct',
      itemFields: [
        { key: 'x', label: 'Poziția pe imagine', type: 'imagePoint', required: true, help: 'Dă click pe imagine, unde vrei punctul.' },
        { key: 'title', label: 'Titlu', type: 'text', required: true },
        { key: 'text', label: 'Explicația', type: 'textarea', required: true },
      ],
    },
  ],
  empty: () => ({ type: 'annotated', image: '', imageAlt: '', points: [] }),
  validate: (block) => [
    ...requireText(block.image, 'Imaginea'),
    ...requireText(block.imageAlt, 'Descrierea imaginii'),
    ...(block.points.length > 0 ? [] : ['Adaugă cel puțin un punct.']),
    ...block.points.flatMap((p, i) => [
      ...requirePercent(p.x, `Punctul ${i + 1}: x`), ...requirePercent(p.y, `Punctul ${i + 1}: y`),
      ...requireText(p.title, `Punctul ${i + 1}: titlul`), ...requireText(p.text, `Punctul ${i + 1}: explicația`),
    ]),
  ],
  Component: AnnotatedBlockView,
};
