import type { Chapter } from '../types';
import { BlockView } from '../blocks/BlockView';

interface ChapterViewProps {
  chapter: Chapter;
  index: number;
  total: number;
  doneBlocks: ReadonlySet<string>;
  onBlockDone: (blockId: string, score?: number) => void;
}

/** Un capitol = titlul + blocurile lui, în ordine (decizia 18). */
export function ChapterView({ chapter, index, total, doneBlocks, onBlockDone }: ChapterViewProps) {
  return (
    <article className="space-y-8" aria-labelledby={`capitol-${index}`}>
      <header>
        <p className="text-sm font-semibold uppercase tracking-wide text-accent-700">
          Capitolul {index + 1} din {total}
        </p>
        <h2 id={`capitol-${index}`} className="mt-1 text-2xl font-bold text-navy-900">{chapter.title}</h2>
      </header>

      {chapter.blocks.map((block) => (
        <BlockView key={block.id} block={block} done={doneBlocks.has(block.id)} onDone={onBlockDone} />
      ))}
    </article>
  );
}
