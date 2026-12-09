import type { Category, Lesson, Scenario } from '../types';
import categoriesSeed from '../data/categories.json';

/**
 * Conținutul scris în proiect (src/data): face parte din site, nu se modifică din editor
 * (etapa 7 — în editor apare cu eticheta „Din proiect”, cu „Duplică în editor”).
 * Conținutul creat din editor vine din Supabase și se adaugă peste acesta (vezi contentStore.ts).
 */
const lessonModules = import.meta.glob<Lesson>('../data/lessons/*.json', { eager: true, import: 'default' });
const scenarioModules = import.meta.glob<Scenario>('../data/scenarios/*.json', { eager: true, import: 'default' });

export const seedData = {
  categories: categoriesSeed as Category[],
  lessons: Object.values(lessonModules),
  scenarios: Object.values(scenarioModules),
};
