import type { Category, CategoryBadge, Difficulty, Lesson, Scenario, Source } from '../types';

/**
 * Regulile conținutului (etapa 7), folosite în trei locuri:
 *  • în editor — mesajele de sub câmpuri și lista „Ce mai lipsește” de dinainte de „Publică”;
 *  • la încărcarea conținutului din editor pe site — un rând stricat e ignorat, nu blochează pagina;
 *  • în teste.
 * Conținutul din proiect (src/data) respectă aceleași reguli.
 */

export interface Issue {
  /** Câmpul vizat (ex. „title”, „options.2.text”, „sources.0.url”), ca editorul să-l poată evidenția. */
  field: string;
  message: string;
}

export const DIFFICULTIES: { value: Difficulty; label: string }[] = [
  { value: 'usor', label: 'Ușor' },
  { value: 'mediu', label: 'Mediu' },
  { value: 'avansat', label: 'Avansat' },
];

export const LIMITS = {
  title: { min: 3, max: 100 },
  categoryTitle: { min: 3, max: 50 },
  slug: { min: 3, max: 60 },
  description: { min: 10, max: 300 },
  situation: { min: 20, max: 1200 },
  text: { max: 600 },
  timeLimitSec: { min: 10, max: 120 },
  options: { min: 3, max: 4 },
  badgeTitle: { min: 3, max: 30 },
  badgeId: { max: 40 },
} as const;

/** Adrese rezervate de site: o lecție sau o categorie nu le poate folosi. */
export const RESERVED_SLUGS = ['exerseaza', 'nou', 'admin'];

// ——— Ajutoare ———

const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** „Ulei aprins în tigaie!” → „ulei-aprins-in-tigaie”. */
export function slugify(text: string, max: number = LIMITS.slug.max): string {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, max)
    .replace(/-+$/, '');
}

/** Adresa tastată de mână: aceleași reguli ca slugify, dar lasă cratima de la final (se scrie în continuare). */
export function slugInput(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+/, '')
    .slice(0, LIMITS.slug.max);
}

/** Id nou pentru conținutul creat din editor (prefixul „ed-” nu se suprapune cu id-urile din proiect). */
export function newEditorId(): string {
  const random = typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID().replace(/-/g, '').slice(0, 10)
    : Math.random().toString(36).slice(2, 12);
  return `ed-${random}`;
}

/** Câte „caractere vizibile” are un text (un emoji compus = unul). */
export function visibleLength(text: string): number {
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    return [...new Intl.Segmenter('ro', { granularity: 'grapheme' }).segment(text)].length;
  }
  return [...text].length;
}

/** Textul e un singur emoji (sau un simbol scurt)? */
export function isEmoji(text: string): boolean {
  const value = text.trim();
  return value.length > 0 && visibleLength(value) === 1 && /\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(value);
}

function isUrl(text: string): boolean {
  try {
    const url = new URL(text);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}

const str = (value: unknown): string => (typeof value === 'string' ? value : '');

function textIssue(field: string, label: string, value: unknown, min: number, max: number): Issue[] {
  const text = str(value).trim();
  if (text.length === 0) return [{ field, message: `Completează „${label}”.` }];
  if (text.length < min) return [{ field, message: `„${label}” e prea scurt (minimum ${min} caractere).` }];
  if (text.length > max) return [{ field, message: `„${label}” e prea lung (maximum ${max} caractere, acum ${text.length}).` }];
  return [];
}

function slugIssues(slug: unknown, taken: Set<string>, what: string): Issue[] {
  const value = str(slug);
  if (!value) return [{ field: 'slug', message: 'Completează adresa (se poate genera din titlu).' }];
  if (!SLUG_PATTERN.test(value) || value.length < LIMITS.slug.min || value.length > LIMITS.slug.max) {
    return [{ field: 'slug', message: `Adresa poate conține doar litere mici fără diacritice, cifre și cratime (${LIMITS.slug.min}–${LIMITS.slug.max} caractere).` }];
  }
  if (RESERVED_SLUGS.includes(value)) return [{ field: 'slug', message: `Adresa „${value}” e rezervată de site. Alege alta.` }];
  if (taken.has(value)) return [{ field: 'slug', message: `Există deja ${what} cu adresa „${value}”. Alege alta.` }];
  return [];
}

export function sourceIssues(sources: unknown, required: boolean): Issue[] {
  const list = Array.isArray(sources) ? (sources as Partial<Source>[]) : [];
  const issues: Issue[] = [];
  if (required && list.length === 0) issues.push({ field: 'sources', message: 'Adaugă cel puțin o sursă oficială (ex. IGSU, DSU).' });
  list.forEach((source, index) => {
    const n = index + 1;
    if (!str(source?.title).trim()) issues.push({ field: `sources.${index}.title`, message: `Sursa ${n}: completează titlul.` });
    if (!str(source?.publisher).trim()) issues.push({ field: `sources.${index}.publisher`, message: `Sursa ${n}: completează instituția.` });
    if (!isUrl(str(source?.url).trim())) issues.push({ field: `sources.${index}.url`, message: `Sursa ${n}: adresa trebuie să înceapă cu https://.` });
  });
  return issues;
}

// ——— Categorii ———

export interface CategoryContext {
  /** Toate categoriile (din proiect și din editor), în afară de cea editată. */
  otherCategories: Category[];
  /** Id-urile tuturor insignelor existente (fixe + ale altor categorii). */
  takenBadgeIds: Set<string>;
}

export function badgeIdFor(title: string): string {
  return slugify(title, LIMITS.badgeId.max);
}

function badgeIssues(badge: CategoryBadge | undefined, ctx: CategoryContext): Issue[] {
  if (!badge) return [];
  const issues = textIssue('badge.title', 'Numele insignei', badge.title, LIMITS.badgeTitle.min, LIMITS.badgeTitle.max);
  if (!isEmoji(str(badge.icon))) issues.push({ field: 'badge.icon', message: 'Alege un emoji pentru insignă.' });
  if (!badge.id || !SLUG_PATTERN.test(badge.id) || badge.id.length > LIMITS.badgeId.max) {
    issues.push({ field: 'badge.title', message: 'Numele insignei trebuie să conțină cel puțin o literă sau cifră.' });
  } else if (ctx.takenBadgeIds.has(badge.id)) {
    issues.push({ field: 'badge.title', message: 'Există deja o insignă cu acest nume. Alege altul.' });
  }
  return issues;
}

/** Ce trebuie să aibă o categorie ca să poată fi publicată. */
export function validateCategory(category: Category, ctx: CategoryContext): Issue[] {
  return [
    ...textIssue('title', 'Titlu', category.title, LIMITS.categoryTitle.min, LIMITS.categoryTitle.max),
    ...slugIssues(category.slug, new Set(ctx.otherCategories.map((item) => item.slug)), 'o categorie'),
    ...textIssue('description', 'Descriere', category.description, LIMITS.description.min, LIMITS.description.max),
    ...(isEmoji(str(category.icon)) ? [] : [{ field: 'icon', message: 'Alege un emoji pentru categorie.' }]),
    ...badgeIssues(category.badge, ctx),
  ];
}

// ——— Scenarii ———

export interface ScenarioContext {
  /** Toate scenariile, în afară de cel editat. */
  otherScenarios: Scenario[];
  /** Categoriile în care poate intra scenariul. */
  categories: Category[];
  lessons: Lesson[];
}

/** Ce trebuie să aibă un scenariu ca să poată fi publicat. */
export function validateScenario(scenario: Scenario, ctx: ScenarioContext): Issue[] {
  const issues: Issue[] = [
    ...textIssue('title', 'Titlu', scenario.title, 5, LIMITS.title.max),
    ...slugIssues(scenario.slug, new Set(ctx.otherScenarios.map((item) => item.slug)), 'un scenariu'),
  ];
  if (!ctx.categories.some((category) => category.id === scenario.categoryId)) {
    issues.push({ field: 'categoryId', message: 'Alege categoria scenariului.' });
  }
  if (!DIFFICULTIES.some((item) => item.value === scenario.difficulty)) issues.push({ field: 'difficulty', message: 'Alege dificultatea.' });
  const time = scenario.timeLimitSec ?? 30;
  if (!Number.isInteger(time) || time < LIMITS.timeLimitSec.min || time > LIMITS.timeLimitSec.max) {
    issues.push({ field: 'timeLimitSec', message: `Timpul de răspuns trebuie să fie între ${LIMITS.timeLimitSec.min} și ${LIMITS.timeLimitSec.max} de secunde.` });
  }
  issues.push(...textIssue('situation', 'Situația', scenario.situation, LIMITS.situation.min, LIMITS.situation.max));

  const options = Array.isArray(scenario.options) ? scenario.options : [];
  if (options.length < LIMITS.options.min || options.length > LIMITS.options.max) {
    issues.push({ field: 'options', message: `Un scenariu are ${LIMITS.options.min} sau ${LIMITS.options.max} variante (acum ${options.length}).` });
  }
  options.forEach((option, index) => {
    const letter = String.fromCharCode(65 + index);
    issues.push(
      ...textIssue(`options.${index}.text`, `Varianta ${letter}`, option?.text, 2, 200),
      ...textIssue(`options.${index}.consequence`, `Consecința variantei ${letter}`, option?.consequence, 5, LIMITS.text.max),
    );
  });
  const correct = options.filter((option) => option?.isCorrect === true).length;
  if (correct !== 1) {
    issues.push({ field: 'options', message: correct === 0 ? 'Bifează varianta corectă.' : 'Doar o singură variantă poate fi corectă.' });
  }
  issues.push(
    ...textIssue('timeoutConsequence', 'Ce se întâmplă dacă nu reacționezi', scenario.timeoutConsequence, 5, LIMITS.text.max),
    ...textIssue('explanation', 'De ce?', scenario.explanation, 10, LIMITS.text.max),
    ...sourceIssues(scenario.sources, true),
  );
  if (scenario.relatedLessonSlug && !ctx.lessons.some((lesson) => lesson.slug === scenario.relatedLessonSlug)) {
    issues.push({ field: 'relatedLessonSlug', message: 'Lecția legată nu mai există. Alege alta sau niciuna.' });
  }
  return issues;
}

/** Pentru „Salvează ciorna” e de ajuns un titlu și o adresă liberă. */
export function draftIssues(item: { title: string; slug: string }, takenSlugs: Set<string>, what: string): Issue[] {
  return [
    ...(str(item.title).trim() ? [] : [{ field: 'title', message: 'Dă-i măcar un titlu, ca să-l găsești în listă.' }]),
    ...slugIssues(item.slug, takenSlugs, what),
  ];
}

// ——— Verificarea formei, la încărcarea pe site (fără să depindem de restul conținutului) ———

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

export function looksLikeCategory(value: unknown): value is Category {
  return isObject(value) && typeof value.id === 'string' && typeof value.slug === 'string'
    && typeof value.title === 'string' && typeof value.description === 'string' && typeof value.icon === 'string'
    && (value.badge === undefined || (isObject(value.badge) && typeof value.badge.id === 'string'
      && typeof value.badge.title === 'string' && typeof value.badge.icon === 'string'));
}

export function looksLikeScenario(value: unknown): value is Scenario {
  if (!isObject(value) || !Array.isArray(value.options) || !Array.isArray(value.sources)) return false;
  return typeof value.id === 'string' && typeof value.slug === 'string' && typeof value.categoryId === 'string'
    && typeof value.title === 'string' && typeof value.situation === 'string'
    && value.options.every((option) => isObject(option) && typeof option.text === 'string'
      && typeof option.consequence === 'string' && typeof option.isCorrect === 'boolean');
}

export function looksLikeLesson(value: unknown): value is Lesson {
  if (!isObject(value) || !Array.isArray(value.chapters) || !Array.isArray(value.sources) || !Array.isArray(value.tags)) return false;
  return typeof value.id === 'string' && typeof value.slug === 'string' && typeof value.categoryId === 'string'
    && typeof value.title === 'string' && typeof value.summary === 'string'
    && value.chapters.every((chapter) => isObject(chapter) && typeof chapter.title === 'string' && Array.isArray(chapter.blocks)
      && chapter.blocks.every((block) => isObject(block) && typeof block.id === 'string' && typeof block.type === 'string'));
}
