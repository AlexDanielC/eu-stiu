import type { Category, Lesson, Scenario } from '../types';
import { supabase } from '../lib/supabase';
import { looksLikeCategory, looksLikeLesson, looksLikeScenario } from '../services/contentValidation';
import { readJson, removeKey, writeJson } from '../utils/storage';
import { seedData } from './seed';

/**
 * Tot conținutul pe care îl vede site-ul (etapa 7) = conținutul din proiect (src/data)
 * + conținutul PUBLICAT din editor (Supabase, tabelul content_items).
 *
 * • La pornire, site-ul cere o singură dată conținutul publicat (App așteaptă cel mult câteva secunde).
 * • Ultima variantă primită se păstrează în browser: dacă serverul nu răspunde, se folosește ea
 *   (iar conținutul din proiect e oricum mereu disponibil).
 * • Când adminul publică / retrage ceva, editorul cere reîncărcarea → site-ul se actualizează pe loc.
 * Scorul de pregătire, insignele, căutarea și graficele citesc de aici, deci includ automat conținutul nou.
 */

export type ContentKind = 'category' | 'lesson' | 'scenario';
export type ContentStatus = 'draft' | 'published' | 'archived';

/** Un rând din content_items, așa cum îl folosește aplicația. */
export interface ContentRow {
  id: string;
  kind: ContentKind;
  status: ContentStatus;
  data: unknown;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface DbContentRow {
  id: string;
  kind: ContentKind;
  status: ContentStatus;
  data: unknown;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export const contentRowFrom = (row: DbContentRow): ContentRow => ({
  id: row.id, kind: row.kind, status: row.status, data: row.data,
  sortOrder: row.sort_order, createdAt: row.created_at, updatedAt: row.updated_at,
});

interface Merged {
  categories: Category[];
  lessons: Lesson[];
  scenarios: Scenario[];
  /** Id-urile venite din editor. */
  editorIds: Set<string>;
}

const CACHE_KEY = 'editorContent';
/** Cât așteaptă site-ul răspunsul serverului la pornire, înainte să meargă mai departe cu ce are. */
const STARTUP_WAIT_MS = 4000;

const projectIds = new Set([
  ...seedData.categories.map((item) => item.id),
  ...seedData.lessons.map((item) => item.id),
  ...seedData.scenarios.map((item) => item.id),
]);

/** Combină conținutul din proiect cu rândurile publicate; ce e stricat sau se suprapune e ignorat. */
function merge(rows: ContentRow[]): Merged {
  const published = rows.filter((row) => row.status === 'published' && !projectIds.has(row.id));
  const takenSlugs = {
    category: new Set(seedData.categories.map((item) => item.slug)),
    lesson: new Set(seedData.lessons.map((item) => item.slug)),
    scenario: new Set(seedData.scenarios.map((item) => item.slug)),
  };
  const accept = (kind: ContentKind, slug: string) => {
    if (takenSlugs[kind].has(slug)) return false;
    takenSlugs[kind].add(slug);
    return true;
  };

  const lastOrder = Math.max(0, ...seedData.categories.map((item) => item.order));
  const editorCategories = published
    .filter((row) => row.kind === 'category' && looksLikeCategory(row.data) && row.data.id === row.id)
    .sort((a, b) => a.sortOrder - b.sortOrder || a.createdAt.localeCompare(b.createdAt))
    .map((row, index) => ({ ...(row.data as Category), order: lastOrder + 1 + index }))
    .filter((category) => accept('category', category.slug));
  const categories = [...seedData.categories, ...editorCategories].sort((a, b) => a.order - b.order);
  const categoryIds = new Set(categories.map((item) => item.id));

  const editorLessons = published
    .filter((row) => row.kind === 'lesson' && looksLikeLesson(row.data) && row.data.id === row.id)
    .map((row) => row.data as Lesson)
    .filter((lesson) => categoryIds.has(lesson.categoryId) && accept('lesson', lesson.slug));
  const editorScenarios = published
    .filter((row) => row.kind === 'scenario' && looksLikeScenario(row.data) && row.data.id === row.id)
    .map((row) => row.data as Scenario)
    .filter((scenario) => categoryIds.has(scenario.categoryId) && accept('scenario', scenario.slug));

  return {
    categories,
    lessons: [...seedData.lessons, ...editorLessons],
    scenarios: [...seedData.scenarios, ...editorScenarios],
    editorIds: new Set([...editorCategories, ...editorLessons, ...editorScenarios].map((item) => item.id)),
  };
}

function readCache(): ContentRow[] {
  const cached = readJson<unknown>(CACHE_KEY, null);
  return Array.isArray(cached) ? (cached as ContentRow[]).filter((row) => row && typeof row === 'object' && typeof row.id === 'string') : [];
}

let current: Merged = merge(readCache());
let version = 0;
let settled = false;
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();

function notify(): void {
  version += 1;
  listeners.forEach((listener) => listener());
}

async function fetchPublished(): Promise<boolean> {
  const { data, error } = await supabase
    .from('content_items')
    .select('id, kind, status, data, sort_order, created_at, updated_at')
    .eq('status', 'published');
  if (error || !data) {
    if (error) console.error('Conținutul din editor nu s-a putut încărca:', error);
    return false;
  }
  const rows = (data as DbContentRow[]).map(contentRowFrom);
  writeJson(CACHE_KEY, rows);
  current = merge(rows);
  return true;
}

export const contentStore = {
  categories(): Category[] {
    return current.categories;
  },
  lessons(): Lesson[] {
    return current.lessons;
  },
  scenarios(): Scenario[] {
    return current.scenarios;
  },

  /** Elementul vine din editor (nu din fișierele proiectului)? */
  isFromEditor(id: string): boolean {
    return current.editorIds.has(id);
  },
  isFromProject(id: string): boolean {
    return projectIds.has(id);
  },

  /** A răspuns serverul (sau a trecut timpul de așteptare de la pornire)? */
  isSettled(): boolean {
    return settled;
  },
  version(): number {
    return version;
  },
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  },

  /** Prima încărcare, la pornirea site-ului (o singură dată). */
  start(): Promise<void> {
    if (!loading) {
      const timeout = new Promise<void>((resolve) => setTimeout(resolve, STARTUP_WAIT_MS));
      loading = Promise.race([fetchPublished().catch(() => false), timeout]).then(() => {
        settled = true;
        notify();
      });
    }
    return loading;
  },

  /** Reîncarcă după o modificare făcută în editor. */
  async reload(): Promise<boolean> {
    const ok = await fetchPublished().catch(() => false);
    settled = true;
    notify();
    return ok;
  },

  /** Uită copia din browser (folosit de „Repară și reîncarcă”). */
  clearCache(): void {
    removeKey(CACHE_KEY);
  },
};
