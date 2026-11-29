import type { Category, Lesson, Scenario } from '../types';
import categoriesSeed from '../data/categories.json';
import { readJson, removeKey, writeJson } from '../utils/storage';

/**
 * Datele seed (src/data) copiate în localStorage la prima rulare (decizia 3);
 * de acolo le citesc repository-urile (și, din etapa 7, le va edita adminul).
 *
 * Versiunea seed-ului se calculează AUTOMAT din conținut (amprentă): orice schimbare în
 * src/data înlocuiește datele vechi din browser la următoarea încărcare — nu mai trebuie
 * mărită manual. În plus, date cu formă greșită (ex. lecții în formatul vechi) se refac singure.
 * ATENȚIE (de rezolvat în etapa 7): reîncărcarea seed-ului suprascrie editările locale.
 */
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

/** Amprentă scurtă a conținutului (hash djb2 al textului JSON). */
function fingerprint(value: unknown): string {
  const text = JSON.stringify(value);
  let hash = 5381;
  for (let i = 0; i < text.length; i += 1) hash = ((hash * 33) ^ text.charCodeAt(i)) >>> 0;
  return `${hash.toString(36)}-${text.length.toString(36)}`;
}

const SEED_VERSION = fingerprint(seedData);

/** Verificare minimă a formei: fiecare capitol are o listă de blocuri, fiecare scenariu o listă de variante. */
function storedDataLooksValid(): boolean {
  const lessons = readJson<unknown>(SEED_KEYS.lessons, null);
  const scenarios = readJson<unknown>(SEED_KEYS.scenarios, null);
  const categories = readJson<unknown>(SEED_KEYS.categories, null);
  if (!Array.isArray(lessons) || !Array.isArray(scenarios) || !Array.isArray(categories)) return false;
  const lessonsOk = lessons.every((lesson: Partial<Lesson>) =>
    Array.isArray(lesson?.chapters) && lesson.chapters.every((chapter) => Array.isArray(chapter?.blocks)));
  const scenariosOk = scenarios.every((scenario: Partial<Scenario>) => Array.isArray(scenario?.options));
  return lessonsOk && scenariosOk;
}

let checked = false;

export function ensureSeeded(): void {
  if (checked) return;
  checked = true;
  if (readJson<string | number>(SEED_KEYS.version, '') === SEED_VERSION && storedDataLooksValid()) return;
  writeJson(SEED_KEYS.categories, seedData.categories);
  writeJson(SEED_KEYS.lessons, seedData.lessons);
  writeJson(SEED_KEYS.scenarios, seedData.scenarios);
  writeJson(SEED_KEYS.version, SEED_VERSION);
}

/** Șterge conținutul salvat (nu conturile și nici progresul); la următoarea citire se reface din seed. */
export function resetSeededContent(): void {
  Object.values(SEED_KEYS).forEach((key) => removeKey(key));
  checked = false;
}
