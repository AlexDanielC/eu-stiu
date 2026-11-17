import type { Category, Lesson } from '../types';
import categoriesSeed from '../data/categories.json';

/**
 * Sursa unică de date pentru categorii și lecții.
 * Săptămâna 1: citește datele seed (JSON) din src/data.
 * Ulterior: datele vor fi copiate în localStorage la prima rulare
 * și editate din interfața de admin, fără ca paginile să se schimbe.
 */

const lessonModules = import.meta.glob<Lesson>('../data/lessons/*.json', {
  eager: true,
  import: 'default',
});

const categories = [...(categoriesSeed as Category[])].sort((a, b) => a.order - b.order);
const lessons = Object.values(lessonModules);

export const LessonRepository = {
  getCategories(): Category[] {
    return categories;
  },

  getCategoryBySlug(slug: string): Category | undefined {
    return categories.find((category) => category.slug === slug);
  },

  getLessonsByCategory(categoryId: string): Lesson[] {
    return lessons.filter((lesson) => lesson.categoryId === categoryId);
  },

  countLessonsByCategory(categoryId: string): number {
    return this.getLessonsByCategory(categoryId).length;
  },

  getLessonBySlug(slug: string): Lesson | undefined {
    return lessons.find((lesson) => lesson.slug === slug);
  },
};
