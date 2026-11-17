import type { Category, Lesson } from '../types';
import categoriesSeed from '../data/categories.json';
import { readJson, writeJson } from '../utils/storage';

/**
 * Sursa unică de date pentru categorii și lecții (decizia 3 din specificație):
 * la prima rulare, datele seed din src/data sunt copiate în localStorage;
 * de acolo le citește aplicația (și, din săpt. 6, le va edita adminul).
 *
 * SEED_VERSION: se mărește când se schimbă fișierele din src/data, ca browserele
 * care au deja date vechi să primească noul seed.
 * ATENȚIE (de rezolvat în săpt. 6): reîncărcarea seed-ului suprascrie editările locale.
 */
const SEED_VERSION = 2;

const KEYS = {
  version: 'seedVersion',
  categories: 'categories',
  lessons: 'lessons',
} as const;

const lessonModules = import.meta.glob<Lesson>('../data/lessons/*.json', {
  eager: true,
  import: 'default',
});

function ensureSeeded(): void {
  if (readJson<number>(KEYS.version, 0) === SEED_VERSION) return;
  writeJson(KEYS.categories, categoriesSeed as Category[]);
  writeJson(KEYS.lessons, Object.values(lessonModules));
  writeJson(KEYS.version, SEED_VERSION);
}

function readCategories(): Category[] {
  ensureSeeded();
  const stored = readJson<Category[]>(KEYS.categories, categoriesSeed as Category[]);
  return [...stored].sort((a, b) => a.order - b.order);
}

function readLessons(): Lesson[] {
  ensureSeeded();
  return readJson<Lesson[]>(KEYS.lessons, Object.values(lessonModules));
}

export const LessonRepository = {
  getCategories(): Category[] {
    return readCategories();
  },

  getCategoryBySlug(slug: string): Category | undefined {
    return readCategories().find((category) => category.slug === slug);
  },

  getLessonsByCategory(categoryId: string): Lesson[] {
    return readLessons().filter((lesson) => lesson.categoryId === categoryId);
  },

  countLessonsByCategory(categoryId: string): number {
    return this.getLessonsByCategory(categoryId).length;
  },

  getLessonBySlug(slug: string): Lesson | undefined {
    return readLessons().find((lesson) => lesson.slug === slug);
  },
};
