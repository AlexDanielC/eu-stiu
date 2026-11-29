import { useEffect, useRef, useState } from 'react';
import type { Block } from '../types';
import { definitionOf, validateBlock } from './registry';

interface BlockViewProps {
  block: Block;
  done: boolean;
  onDone: (blockId: string, score?: number) => void;
}

/**
 * Afișează un bloc prin definiția lui din registru. Blocurile interactive primesc o etichetă
 * (tipul + „✓ Terminat”). Blocul apare animat când ajunge pe ecran (doar cu animații permise).
 * Un bloc invalid nu se afișează, iar problema se raportează în consolă (testele o prind).
 */
export function BlockView({ block, done, onDone }: BlockViewProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const problems = validateBlock(block);

  useEffect(() => {
    const element = ref.current;
    if (!element || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return undefined;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) {
        setVisible(true);
        observer.disconnect();
      }
    }, { rootMargin: '0px 0px -40px 0px' });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const problemText = problems.join(' ');
  useEffect(() => {
    if (problemText) console.error(`Blocul „${block.id}” (${block.type}) nu e valid: ${problemText}`);
  }, [block.id, block.type, problemText]);

  if (problems.length > 0) return null;

  const definition = definitionOf(block);
  const Component = definition.Component;

  return (
    <div
      ref={ref}
      className={`reveal no-select ${visible ? 'is-visible' : ''} ${definition.interactive ? 'rounded-3xl border border-navy-100 bg-white p-5 shadow-sm sm:p-6' : ''}`}
      data-block-type={block.type}
      data-block-id={block.id}
      data-done={done}
    >
      {definition.interactive && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-50 px-3 py-1 text-xs font-bold uppercase tracking-wide text-accent-700">
            <span aria-hidden="true">{definition.icon}</span> {definition.label}
          </span>
          {done && (
            <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800 motion-safe:animate-pop">✓ Terminat</span>
          )}
        </div>
      )}
      <Component block={block} done={done} onDone={(score?: number) => onDone(block.id, score)} />
    </div>
  );
}
