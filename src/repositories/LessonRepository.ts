import type { Category, Lesson } from '../types';
import { contentStore } from './contentStore';

/** Categoriile și lecțiile site-ului: din proiect + publicate din editor (vezi contentStore.ts). */

function readCategories(): Category[] {
  return contentStore.categories();
}

function readLessons(): Lesson[] {
  return contentStore.lessons();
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

  getLessonsByCategory(categoryId: string): Lesson[] {
    return readLessons().filter((lesson) => lesson.categoryId === categoryId);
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
