import type { Category, Lesson, Scenario } from '../types';
import categoriesSeed from '../data/categories.json';
import { readJson, writeJson } from '../utils/storage';

/**
 * Datele seed (src/data) copiate în localStorage la prima rulare (decizia 3);
 * de acolo le citesc repository-urile (și, din etapa 7, le va edita adminul).
 *
 * SEED_VERSION: se mărește când se schimbă fișierele din src/data, ca browserele
 * care au deja date vechi să primească noul seed.
 * ATENȚIE (de rezolvat în etapa 7): reîncărcarea seed-ului suprascrie editările locale.
 */
const SEED_VERSION = 3;

export const SEED_KEYS = {
  version: 'seedVersion',
  categories: 'categories',
  lessons: 'lessons',
  scenarios: 'scenarios',
} as const;

const lessonModules = import.meta.glob<Lesson>('../data/lessons/*.json', { eager: true, import: 'default' });
const scenarioModules = import.meta.glob<Scenario>('../data/scenarios/*.json', { eager: true, import: 'default' });

export const seedData = {
  categories: categoriesSeed as Category[],
  lessons: Object.values(lessonModules),
  scenarios: Object.values(scenarioModules),
};

export function ensureSeeded(): void {
  if (readJson<number>(SEED_KEYS.version, 0) === SEED_VERSION) return;
  writeJson(SEED_KEYS.categories, seedData.categories);
  writeJson(SEED_KEYS.lessons, seedData.lessons);
  writeJson(SEED_KEYS.scenarios, seedData.scenarios);
  writeJson(SEED_KEYS.version, SEED_VERSION);
}
