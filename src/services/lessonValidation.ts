import type { Lesson } from '../types';
import { definitionOf, validateBlock } from '../blocks/registry';
import { DIFFICULTIES, LIMITS, RESERVED_SLUGS, sourceIssues, type Issue } from './contentValidation';
import { isLive, LESSON_LIMITS, type EditorContent } from './editorService';

/**
 * Verificările unei lecții înainte de publicare (etapa 7b). Stau separat de contentValidation.ts
 * pentru că folosesc registrul blocurilor (cu componentele lor) — se descarcă doar în editor.
 */

const str = (value: unknown) => (typeof value === 'string' ? value.trim() : '');

/** Id-ul câmpului din formular pentru blocul `blockIndex` din capitolul `chapterIndex`. */
export const blockField = (chapterIndex: number, blockIndex: number) => `chapters.${chapterIndex}.blocks.${blockIndex}`;

export function lessonSlugIssues(lesson: Lesson, content: EditorContent): Issue[] {
  const slug = lesson.slug;
  const taken = new Set(content.lessons.filter((item) => item.id !== lesson.id).map((item) => item.data.slug));
  if (!slug) return [{ field: 'slug', message: 'Completează adresa (se poate genera din titlu).' }];
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length < LIMITS.slug.min || slug.length > LIMITS.slug.max) {
    return [{ field: 'slug', message: `Adresa poate conține doar litere mici fără diacritice, cifre și cratime (${LIMITS.slug.min}–${LIMITS.slug.max} caractere).` }];
  }
  if (RESERVED_SLUGS.includes(slug)) return [{ field: 'slug', message: `Adresa „${slug}” e rezervată de site. Alege alta.` }];
  if (taken.has(slug)) return [{ field: 'slug', message: `Există deja o lecție cu adresa „${slug}”. Alege alta.` }];
  return [];
}

export function lessonDraftIssues(lesson: Lesson, content: EditorContent): Issue[] {
  return [
    ...(str(lesson.title) ? [] : [{ field: 'title', message: 'Dă-i măcar un titlu, ca s-o găsești în listă.' }]),
    ...lessonSlugIssues(lesson, content),
  ];
}

export function lessonPublishIssues(lesson: Lesson, content: EditorContent): Issue[] {
  const issues: Issue[] = [];
  const title = str(lesson.title);
  if (!title) issues.push({ field: 'title', message: 'Completează „Titlu”.' });
  else if (title.length < 5 || title.length > LIMITS.title.max) issues.push({ field: 'title', message: `Titlul trebuie să aibă între 5 și ${LIMITS.title.max} de caractere.` });
  issues.push(...lessonSlugIssues(lesson, content));

  const category = content.categories.find((item) => item.id === lesson.categoryId && item.status !== 'archived');
  if (!category) issues.push({ field: 'categoryId', message: 'Alege categoria lecției.' });
  else if (!isLive(category)) {
    issues.push({ field: 'categoryId', message: `Categoria „${category.data.title || 'fără titlu'}” nu e publicată încă. Public-o întâi, apoi lecția.` });
  }

  const summary = str(lesson.summary);
  if (summary.length < LESSON_LIMITS.summary.min || summary.length > LESSON_LIMITS.summary.max) {
    issues.push({ field: 'summary', message: `Rezumatul trebuie să aibă între ${LESSON_LIMITS.summary.min} și ${LESSON_LIMITS.summary.max} de caractere (acum ${summary.length}).` });
  }
  if (!DIFFICULTIES.some((item) => item.value === lesson.difficulty)) issues.push({ field: 'difficulty', message: 'Alege dificultatea.' });
  if (!Number.isInteger(lesson.durationMin) || lesson.durationMin < LESSON_LIMITS.duration.min || lesson.durationMin > LESSON_LIMITS.duration.max) {
    issues.push({ field: 'durationMin', message: `Durata trebuie să fie între ${LESSON_LIMITS.duration.min} și ${LESSON_LIMITS.duration.max} de minute.` });
  }

  if (lesson.chapters.length === 0) issues.push({ field: 'chapters', message: 'Adaugă cel puțin un capitol.' });
  const ids = new Set<string>();
  let interactive = 0;
  lesson.chapters.forEach((chapter, c) => {
    const where = `Capitolul ${c + 1}`;
    if (!str(chapter.title)) issues.push({ field: `chapters.${c}.title`, message: `${where}: completează titlul.` });
    if (chapter.blocks.length === 0) issues.push({ field: `chapters.${c}.title`, message: `${where}: adaugă cel puțin un bloc.` });
    chapter.blocks.forEach((block, b) => {
      if (ids.has(block.id)) issues.push({ field: blockField(c, b), message: `${where}, blocul ${b + 1}: id dublat („${block.id}”).` });
      ids.add(block.id);
      let problems: string[];
      try {
        problems = validateBlock(block);
      } catch {
        problems = ['blocul e stricat.'];
      }
      if (problems.length === 0 && definitionOf(block).interactive) interactive += 1;
      const label = (() => { try { return definitionOf(block).label; } catch { return block.type; } })();
      problems.forEach((problem) => issues.push({ field: blockField(c, b), message: `${where}, blocul ${b + 1} (${label}): ${problem}` }));
    });
  });
  if (lesson.chapters.length > 0 && interactive === 0) {
    issues.push({ field: 'chapters', message: 'Adaugă cel puțin un bloc interactiv (quiz, ordonează pașii, adevărat / fals, găsește pericolele, potrivește perechi, sortează, mini-scenariu), ca lecția să se poată termina.' });
  }
  issues.push(...sourceIssues(lesson.sources, true));
  return issues;
}
