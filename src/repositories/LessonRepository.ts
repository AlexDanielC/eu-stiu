import type { Category, Lesson } from '../types';
import { readJson } from '../utils/storage';
import { ensureSeeded, SEED_KEYS, seedData } from './seed';

/** Sursa unică de date pentru categorii și lecții (vezi seed.ts). */

function readCategories(): Category[] {
  ensureSeeded();
  const stored = readJson<Category[]>(SEED_KEYS.categories, seedData.categories);
  return [...stored].sort((a, b) => a.order - b.order);
}

function readLessons(): Lesson[] {
  ensureSeeded();
  return readJson<Lesson[]>(SEED_KEYS.lessons, seedData.lessons);
}

export const LessonRepository = {
  getCategories(): Category[] {
    return readCategories();
  },

  getCategoryBySlug(slug: string): Category | undefined {
    return readCategories().find((category) => category.slug === slug);
  },

  getCategoryById(id: string): Category | undefined {
    return readCategories().find((category) => category.id === id);
  },

  /** Lecțiile categoriei; cele de test (isDraft) la final. */
  getLessonsByCategory(categoryId: string): Lesson[] {
    return readLessons()
      .filter((lesson) => lesson.categoryId === categoryId)
      .sort((a, b) => Number(a.isDraft ?? false) - Number(b.isDraft ?? false));
  },

  countLessonsByCategory(categoryId: string): number {
    return this.getLessonsByCategory(categoryId).length;
  },

  getLessonBySlug(slug: string): Lesson | undefined {
    return readLessons().find((lesson) => lesson.slug === slug);
  },

  /** Toate lecțiile (pentru scorul de pregătire și căutare). */
  getAllLessons(): Lesson[] {
    return readLessons();
  },

  getLessonById(id: string): Lesson | undefined {
    return readLessons().find((lesson) => lesson.id === id);
  },
};
