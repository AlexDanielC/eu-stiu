import type { Block, Category, Difficulty, Lesson, Scenario } from '../types';
import { LessonRepository } from '../repositories/LessonRepository';
import { ProgressRepository } from '../repositories/ProgressRepository';
import { ScenarioRepository } from '../repositories/ScenarioRepository';
import { ScenarioResultRepository } from '../repositories/ScenarioResultRepository';
import { isValidScenario } from './scenarioService';

/**
 * Căutarea (etapa 6): în lecții și scenarii, după titlu și text, fără să conteze diacriticele sau literele mari
 * („incendiu” găsește „Incendiu”, „sigurante” găsește „Siguranță”). Toate cuvintele căutate trebuie să apară.
 */

export type ItemType = 'lectie' | 'scenariu';
export type ItemStatus = 'nou' | 'in-curs' | 'terminat';

export interface SearchItem {
  type: ItemType;
  id: string;
  title: string;
  /** Textul scurt afișat (rezumatul lecției / situația scenariului). */
  summary: string;
  /** Tot textul în care se caută (fără titlu). */
  body: string;
  category: Category;
  difficulty: Difficulty;
  status: ItemStatus;
  to: string;
}

export interface SearchFilters {
  query: string;
  categorySlug: string | null;
  type: ItemType | null;
  difficulty: Difficulty | null;
  status: ItemStatus | null;
}

export interface SearchHit {
  item: SearchItem;
  /** Fragmentul în care apare căutarea (sau rezumatul). */
  snippet: string;
}

export const STATUS_LABELS: Record<ItemType, Record<ItemStatus, string>> = {
  lectie: { nou: 'Neîncepută', 'in-curs': 'În curs', terminat: 'Terminată' },
  scenariu: { nou: 'Neîncercat', 'in-curs': 'De reluat', terminat: 'Rezolvat' },
};

// ——— Text fără diacritice, cu aceeași lungime ca originalul (ca să putem evidenția exact unde apare) ———

function foldChar(char: string): string {
  const folded = char.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  return folded.length === 1 ? folded : char.toLowerCase().slice(0, 1) || char;
}

/** Litere mici, fără diacritice; păstrează lungimea textului (o literă → o literă). */
export function fold(text: string): string {
  return text.split('').map(foldChar).join(''); // pe unități UTF-16, ca indicii să corespundă cu textul original
}

export function queryWords(query: string): string[] {
  return fold(query).split(/[^\p{L}\p{N}]+/u).filter((word) => word.length > 0);
}

const stripMarkdown = (text: string) => text.replace(/[*_#>`~]|\[|\]\([^)]*\)/g, '').replace(/\s+/g, ' ').trim();

function blockText(block: Block): string[] {
  switch (block.type) {
    case 'text': return [block.title ?? '', block.body];
    case 'keyPoints': return block.points;
    case 'quiz': return block.questions.flatMap((q) => [q.question, ...q.options, q.explanation]);
    case 'order': return [block.instruction, ...block.steps, block.explanation];
    case 'trueFalse': return [block.instruction, ...block.cards.flatMap((card) => [card.statement, card.explanation])];
    case 'hazards': return [block.instruction, ...block.hazards.flatMap((hazard) => [hazard.title, hazard.explanation])];
    case 'annotated': return [block.title ?? '', ...block.points.flatMap((point) => [point.title, point.text])];
    case 'match': return [block.instruction, ...block.pairs.flatMap((pair) => [pair.left, pair.right]), block.explanation];
    case 'sort': return [block.instruction, ...block.bins, ...block.items.map((item) => item.text), block.explanation];
    case 'compare': return [block.title ?? '', block.beforeLabel, block.afterLabel, block.caption];
    case 'choice': return [block.situation, ...block.options.flatMap((option) => [option.text, option.feedback]), block.explanation];
    default: return [];
  }
}

function lessonBody(lesson: Lesson): string {
  return stripMarkdown([
    lesson.summary, lesson.tags.join(' '),
    ...lesson.chapters.flatMap((chapter) => [chapter.title, ...chapter.blocks.flatMap(blockText)]),
  ].join(' · '));
}

function scenarioBody(scenario: Scenario): string {
  return stripMarkdown([scenario.situation, ...scenario.options.map((option) => option.text), scenario.explanation].join(' · '));
}

/** Toate lecțiile și scenariile, cu statusul utilizatorului (cont sau varianta de test). */
export function buildIndex(learnerId: string): SearchItem[] {
  const categories = new Map(LessonRepository.getCategories().map((category) => [category.id, category]));
  const progress = new Map(ProgressRepository.getByUser(learnerId).map((item) => [item.lessonId, item]));
  const results = new Map(ScenarioResultRepository.getByUser(learnerId).map((item) => [item.scenarioId, item]));

  const lessons = LessonRepository.getAllLessons().flatMap((lesson): SearchItem[] => {
    const category = categories.get(lesson.categoryId);
    if (!category) return [];
    const p = progress.get(lesson.id);
    return [{
      type: 'lectie', id: lesson.id, title: lesson.title, summary: lesson.summary, body: lessonBody(lesson), category,
      difficulty: lesson.difficulty, status: p?.completed ? 'terminat' : p ? 'in-curs' : 'nou',
      to: `/categorii/${category.slug}/${lesson.slug}`,
    }];
  });
  const scenarios = ScenarioRepository.getAll().filter(isValidScenario).flatMap((scenario): SearchItem[] => {
    const category = categories.get(scenario.categoryId);
    if (!category) return [];
    const r = results.get(scenario.id);
    return [{
      type: 'scenariu', id: scenario.id, title: scenario.title, summary: scenario.situation, body: scenarioBody(scenario), category,
      difficulty: scenario.difficulty, status: r?.bestCorrect ? 'terminat' : r ? 'in-curs' : 'nou',
      to: `/categorii/${category.slug}#scenarii`,
    }];
  });
  return [...lessons, ...scenarios];
}

const SNIPPET_LENGTH = 170;

/** Fragmentul din jurul primului cuvânt găsit; dacă nu e în text, rezumatul. */
function snippetFor(item: SearchItem, words: string[]): string {
  const foldedSummary = fold(item.summary);
  if (words.length === 0 || words.some((word) => foldedSummary.includes(word))) return shorten(item.summary);
  const foldedBody = fold(item.body);
  const at = Math.min(...words.map((word) => foldedBody.indexOf(word)).filter((index) => index >= 0));
  if (!Number.isFinite(at)) return shorten(item.summary);
  let start = Math.max(0, at - 50);
  // începe la un cuvânt întreg, nu la jumătatea lui
  if (start > 0) {
    const space = item.body.indexOf(' ', start);
    if (space >= 0 && space < at) start = space + 1;
  }
  const piece = item.body.slice(start, start + SNIPPET_LENGTH);
  return `${start > 0 ? '…' : ''}${piece.trim()}${start + SNIPPET_LENGTH < item.body.length ? '…' : ''}`;
}

const shorten = (text: string) => (text.length > SNIPPET_LENGTH ? `${text.slice(0, SNIPPET_LENGTH).trimEnd()}…` : text);

export function search(index: SearchItem[], filters: SearchFilters): SearchHit[] {
  const words = queryWords(filters.query);
  return index
    .filter((item) =>
      (!filters.categorySlug || item.category.slug === filters.categorySlug)
      && (!filters.type || item.type === filters.type)
      && (!filters.difficulty || item.difficulty === filters.difficulty)
      && (!filters.status || item.status === filters.status))
    .flatMap((item) => {
      if (words.length === 0) return [{ item, rank: 0 }];
      const title = fold(item.title);
      const all = `${title} ${fold(item.summary)} ${fold(item.body)} ${fold(item.category.title)}`;
      if (!words.every((word) => all.includes(word))) return [];
      // în titlu = mai relevant
      const rank = words.filter((word) => title.includes(word)).length * 10 + words.filter((word) => fold(item.summary).includes(word)).length;
      return [{ item, rank }];
    })
    .sort((a, b) => b.rank - a.rank || a.item.category.order - b.item.category.order || a.item.title.localeCompare(b.item.title, 'ro'))
    .map(({ item }) => ({ item, snippet: snippetFor(item, words) }));
}

/** Împarte textul în bucăți, marcând cuvintele căutate (pentru <mark>). */
export function highlight(text: string, words: string[]): { text: string; match: boolean }[] {
  if (words.length === 0) return [{ text, match: false }];
  const folded = fold(text);
  const marks = new Array<boolean>(text.length).fill(false);
  for (const word of words) {
    let from = folded.indexOf(word);
    while (from >= 0) {
      for (let i = from; i < from + word.length; i += 1) marks[i] = true;
      from = folded.indexOf(word, from + word.length);
    }
  }
  const parts: { text: string; match: boolean }[] = [];
  for (let i = 0; i < text.length; i += 1) {
    const last = parts.at(-1);
    if (last && last.match === marks[i]) last.text += text[i];
    else parts.push({ text: text[i] ?? '', match: marks[i] ?? false });
  }
  return parts;
}
