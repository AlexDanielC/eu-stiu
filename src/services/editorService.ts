import type { Category, Lesson, Scenario } from '../types';
import type { ContentKind, ContentRow, ContentStatus } from '../repositories/contentStore';
import { seedData } from '../repositories/seed';
import { STATIC_BADGE_IDS } from './badgeService';
import {
  badgeIdFor, LIMITS, newEditorId, slugify, validateCategory, validateScenario,
  type CategoryContext, type Issue, type ScenarioContext,
} from './contentValidation';

/**
 * Logica editorului admin (etapa 7), fără interfață: lista unificată (proiect + editor),
 * elementele noi / duplicate și contextul pentru verificări.
 */

/** „project” = scris în fișierele proiectului: se vede în editor, dar nu se modifică (doar se duplică). */
export type ItemStatus = ContentStatus | 'project';

export const STATUS_LABELS: Record<ItemStatus, string> = {
  project: 'Din proiect',
  draft: 'Ciornă',
  published: 'Publicat',
  archived: 'Arhivat',
};

export interface EditorItem<T> {
  id: string;
  status: ItemStatus;
  data: T;
  sortOrder: number;
  updatedAt: string | null;
}

export interface EditorContent {
  categories: EditorItem<Category>[];
  lessons: EditorItem<Lesson>[];
  scenarios: EditorItem<Scenario>[];
}

function fromRows<T extends { id: string }>(rows: ContentRow[], kind: ContentKind): EditorItem<T>[] {
  return rows
    .filter((row) => row.kind === kind && typeof row.data === 'object' && row.data !== null)
    .map((row) => ({ id: row.id, status: row.status, data: row.data as T, sortOrder: row.sortOrder, updatedAt: row.updatedAt }));
}

function fromProject<T extends { id: string }>(items: T[]): EditorItem<T>[] {
  return items.map((data) => ({ id: data.id, status: 'project' as const, data, sortOrder: 0, updatedAt: null }));
}

/** Tot ce vede adminul: întâi conținutul din proiect, apoi cel din editor. */
export function editorContent(rows: ContentRow[]): EditorContent {
  return {
    categories: [
      ...fromProject([...seedData.categories].sort((a, b) => a.order - b.order)),
      ...fromRows<Category>(rows, 'category').sort((a, b) => a.sortOrder - b.sortOrder),
    ],
    lessons: [...fromProject(seedData.lessons), ...fromRows<Lesson>(rows, 'lesson')],
    scenarios: [...fromProject(seedData.scenarios), ...fromRows<Scenario>(rows, 'scenario')],
  };
}

/** Se vede pe site? (din proiect sau publicat din editor) */
export const isLive = (item: EditorItem<unknown>) => item.status === 'project' || item.status === 'published';

// ——— Elemente noi ———

export function emptyScenario(categoryId = ''): Scenario {
  return {
    id: newEditorId(),
    categoryId,
    slug: '',
    title: '',
    situation: '',
    difficulty: 'usor',
    timeLimitSec: 30,
    options: [
      { text: '', isCorrect: true, consequence: '' },
      { text: '', isCorrect: false, consequence: '' },
      { text: '', isCorrect: false, consequence: '' },
    ],
    timeoutConsequence: '',
    explanation: '',
    sources: [{ title: '', url: 'https://', publisher: '' }],
  };
}

export function emptyCategory(): Category {
  return { id: newEditorId(), slug: '', title: '', description: '', icon: '📁', order: 0 };
}

/** Adresă liberă pornind de la `base` („ulei-aprins”, „ulei-aprins-2”, …). */
export function freeSlug(base: string, taken: Set<string>): string {
  const root = slugify(base) || 'element';
  if (!taken.has(root)) return root;
  for (let n = 2; ; n += 1) {
    const suffix = `-${n}`;
    const candidate = `${root.slice(0, LIMITS.slug.max - suffix.length).replace(/-+$/, '')}${suffix}`;
    if (!taken.has(candidate)) return candidate;
  }
}

/** Copie identică (cu id și adresă noi), ca ciornă în editor. */
export function duplicateScenario(scenario: Scenario, content: EditorContent): Scenario {
  const copy = structuredClone(scenario);
  copy.id = newEditorId();
  copy.slug = freeSlug(`${scenario.slug}-copie`, new Set(content.scenarios.map((item) => item.data.slug)));
  return copy;
}

export function duplicateCategory(category: Category, content: EditorContent): Category {
  const copy = structuredClone(category);
  copy.id = newEditorId();
  copy.slug = freeSlug(`${category.slug}-copie`, new Set(content.categories.map((item) => item.data.slug)));
  if (copy.badge) {
    copy.badge.id = freeSlug(`${category.badge?.id ?? ''}-copie`, takenBadgeIds(content, copy.id)).slice(0, LIMITS.badgeId.max);
  }
  return copy;
}

// ——— Insigne ———

/** Id-urile insignelor deja folosite (fixe + ale celorlalte categorii). */
export function takenBadgeIds(content: EditorContent, exceptCategoryId: string): Set<string> {
  return new Set([
    ...STATIC_BADGE_IDS,
    ...content.categories.filter((item) => item.id !== exceptCategoryId).flatMap((item) => item.data.badge?.id ?? []),
  ]);
}

/**
 * Insigna gata de salvat: id-ul se generează din nume la PRIMA salvare, apoi rămâne fix chiar dacă
 * numele se schimbă (insignele câștigate de utilizatori îl folosesc). Fără nume = fără insignă.
 */
export function withBadgeId(category: Category, savedBadgeId: string | undefined, content: EditorContent): Category {
  const badge = category.badge;
  if (!badge || !badge.title.trim()) {
    const { badge: _removed, ...rest } = category;
    return rest;
  }
  const id = savedBadgeId || freeSlug(badgeIdFor(badge.title) || 'insigna', takenBadgeIds(content, category.id)).slice(0, LIMITS.badgeId.max);
  return { ...category, badge: { id, title: badge.title.trim(), icon: badge.icon.trim() } };
}

// ——— Contextul verificărilor ———

export function categoryContext(content: EditorContent, categoryId: string): CategoryContext {
  return {
    otherCategories: content.categories.filter((item) => item.id !== categoryId).map((item) => item.data),
    takenBadgeIds: takenBadgeIds(content, categoryId),
  };
}

export function scenarioContext(content: EditorContent, scenarioId: string): ScenarioContext {
  return {
    otherScenarios: content.scenarios.filter((item) => item.id !== scenarioId).map((item) => item.data),
    categories: content.categories.filter((item) => item.status !== 'archived').map((item) => item.data),
    lessons: content.lessons.filter(isLive).map((item) => item.data),
  };
}

/** Verificările de dinainte de publicarea unui scenariu (inclusiv: categoria lui se vede pe site). */
export function scenarioPublishIssues(scenario: Scenario, content: EditorContent): Issue[] {
  const issues = validateScenario(scenario, scenarioContext(content, scenario.id));
  const category = content.categories.find((item) => item.id === scenario.categoryId);
  if (category && !isLive(category)) {
    issues.push({ field: 'categoryId', message: `Categoria „${category.data.title || 'fără titlu'}” nu e publicată încă. Public-o întâi, apoi scenariul.` });
  }
  return issues;
}

export function categoryPublishIssues(category: Category, content: EditorContent): Issue[] {
  return validateCategory(category, categoryContext(content, category.id));
}

/** Conținutul din editor care aparține categoriei (în orice stare, în afară de arhivat). */
export function contentInCategory(content: EditorContent, categoryId: string, includeArchived = false) {
  const keep = (item: EditorItem<{ categoryId: string }>) =>
    item.status !== 'project' && item.data.categoryId === categoryId && (includeArchived || item.status !== 'archived');
  return [...content.scenarios.filter(keep), ...content.lessons.filter(keep)];
}

// ——— Lecții (etapa 7b) ———

export const LESSON_LIMITS = {
  summary: { min: 20, max: 300 },
  duration: { min: 1, max: 60 },
  chapters: { max: 12 },
  blocks: { max: 20 },
  tags: { max: 8 },
} as const;

export function emptyLesson(categoryId = ''): Lesson {
  return {
    id: newEditorId(),
    categoryId,
    slug: '',
    title: '',
    summary: '',
    difficulty: 'usor',
    durationMin: 5,
    tags: [],
    chapters: [{ title: '', blocks: [] }],
    sources: [{ title: '', url: 'https://', publisher: '' }],
    updatedAt: new Date().toISOString().slice(0, 10),
  };
}

export function duplicateLesson(lesson: Lesson, content: EditorContent): Lesson {
  const copy = structuredClone(lesson);
  copy.id = newEditorId();
  copy.slug = freeSlug(`${lesson.slug}-copie`, new Set(content.lessons.map((item) => item.data.slug)));
  return copy;
}

/** Id nou pentru un bloc (unic în lecție). */
export function newBlockId(): string {
  return `b-${newEditorId().slice(3, 11)}`;
}

/** Scenariile (care se văd pe site) legate de o lecție. */
export function scenariosLinkedTo(content: EditorContent, lessonSlug: string) {
  return content.scenarios.filter((item) => isLive(item) && item.data.relatedLessonSlug === lessonSlug);
}
