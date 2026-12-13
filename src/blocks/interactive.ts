import type { BlockType, Lesson } from '../types';

/**
 * Care tipuri de bloc sunt interactive (contează la terminarea lecției) — sursa unică.
 * Stă separat de registry.ts ca progresul (cardurile categoriilor, contul) să se poată calcula
 * fără să se descarce componentele blocurilor (Markdown, drag & drop), adică doar în pagina lecției.
 * TypeScript nu compilează dacă lipsește un tip.
 */
export const INTERACTIVE_TYPES: Record<BlockType, boolean> = {
  text: false,
  keyPoints: false,
  quiz: true,
  order: true,
  trueFalse: true,
  hazards: true,
  annotated: false,
  match: true,
  sort: true,
  compare: false,
  choice: true,
};

/** Id-urile blocurilor interactive dintr-o lecție (cele care contează la terminare). */
export function interactiveBlockIds(lesson: Lesson, chapterIndex?: number): string[] {
  const chapters = chapterIndex === undefined ? lesson.chapters : lesson.chapters.slice(chapterIndex, chapterIndex + 1);
  return chapters.flatMap((chapter) =>
    chapter.blocks.filter((block) => INTERACTIVE_TYPES[block.type as BlockType] === true).map((block) => block.id));
}
