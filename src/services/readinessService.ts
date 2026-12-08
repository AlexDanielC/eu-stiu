import type { Category, Lesson, LessonProgress, RoundRecord, Scenario, ScenarioResult } from '../types';
import type { Plan } from '../types/plan';
import { LessonRepository } from '../repositories/LessonRepository';
import { ProgressRepository } from '../repositories/ProgressRepository';
import { RoundRepository } from '../repositories/RoundRepository';
import { ScenarioRepository } from '../repositories/ScenarioRepository';
import { ScenarioResultRepository } from '../repositories/ScenarioResultRepository';
import { isValidScenario } from './scenarioService';
import { expiryAlerts, planProgress } from './planService';

/**
 * Scorul de pregătire (etapa 6). Se CALCULEAZĂ din date la fiecare afișare, nu se salvează:
 *  - scenarii 50%: un scenariu rezolvat corect = 1 punct, încercat dar greșit / timp expirat = 0,5;
 *  - lecții 25%: lecțiile terminate din toate lecțiile existente;
 *  - Planul meu 25%: procentul Planului (planProgress).
 * Se raportează la tot conținutul existent: când apar scenarii sau lecții noi, scorul scade puțin.
 */
export const WEIGHTS = { scenarios: 0.5, lessons: 0.25, plan: 0.25 } as const;
const TRIED_POINTS = 0.5;

const percent = (part: number, all: number) => (all === 0 ? 0 : Math.round((Math.min(part, all) / all) * 100));

/** Tot ce trebuie pentru scor, insigne și grafice, citit o singură dată. */
export interface ProgressSnapshot {
  categories: Category[];
  scenarios: Scenario[];
  lessons: Lesson[];
  results: Map<string, ScenarioResult>;
  progress: Map<string, LessonProgress>;
  rounds: RoundRecord[];
  plan: Plan | null;
}

export function takeSnapshot(userId: string, plan: Plan | null): ProgressSnapshot {
  return {
    categories: LessonRepository.getCategories(),
    scenarios: ScenarioRepository.getAll().filter(isValidScenario),
    lessons: LessonRepository.getAllLessons(),
    results: new Map(ScenarioResultRepository.getByUser(userId).map((result) => [result.scenarioId, result])),
    progress: new Map(ProgressRepository.getByUser(userId).map((item) => [item.lessonId, item])),
    rounds: RoundRepository.getByUser(userId),
    plan,
  };
}

function scenarioPoints(scenarios: Scenario[], results: Map<string, ScenarioResult>): number {
  return scenarios.reduce((sum, scenario) => {
    const result = results.get(scenario.id);
    return sum + (!result ? 0 : result.bestCorrect ? 1 : TRIED_POINTS);
  }, 0);
}

const isCompleted = (lesson: Lesson, progress: Map<string, LessonProgress>) => progress.get(lesson.id)?.completed === true;

export interface Readiness {
  /** 0–100 */
  total: number;
  scenarios: number;
  lessons: number;
  plan: number;
  counts: {
    scenarios: number;
    solved: number;
    tried: number;
    lessons: number;
    lessonsDone: number;
  };
}

export function readiness(s: ProgressSnapshot): Readiness {
  const solved = s.scenarios.filter((scenario) => s.results.get(scenario.id)?.bestCorrect).length;
  const tried = s.scenarios.filter((scenario) => s.results.has(scenario.id)).length;
  const lessonsDone = s.lessons.filter((lesson) => isCompleted(lesson, s.progress)).length;
  const scenarios = percent(scenarioPoints(s.scenarios, s.results), s.scenarios.length);
  const lessons = percent(lessonsDone, s.lessons.length);
  const plan = s.plan ? planProgress(s.plan).total : 0;
  const total = Math.round(scenarios * WEIGHTS.scenarios + lessons * WEIGHTS.lessons + plan * WEIGHTS.plan);
  return { total, scenarios, lessons, plan, counts: { scenarios: s.scenarios.length, solved, tried, lessons: s.lessons.length, lessonsDone } };
}

// ——— Pe categorii ———

export interface CategoryProgress {
  category: Category;
  scenarios: Scenario[];
  lessons: Lesson[];
  /** 0–100: scenariile (1 / 0,5 puncte) și lecțiile terminate, din tot conținutul categoriei. */
  percent: number;
  solved: number;
  wrong: number;
  untried: number;
  lessonsDone: number;
  /** Media timpilor celor mai bune răspunsuri corecte (secunde); null = niciun răspuns corect. */
  avgReactionSec: number | null;
  /** Totul rezolvat corect și toate lecțiile terminate. */
  complete: boolean;
}

/** Doar categoriile care au conținut (scenarii sau lecții), în ordinea de pe site. */
export function byCategory(s: ProgressSnapshot): CategoryProgress[] {
  return s.categories.flatMap((category) => {
    const scenarios = s.scenarios.filter((item) => item.categoryId === category.id);
    const lessons = s.lessons.filter((item) => item.categoryId === category.id);
    if (scenarios.length + lessons.length === 0) return [];
    const results = scenarios.map((scenario) => s.results.get(scenario.id));
    const solved = results.filter((result) => result?.bestCorrect).length;
    const wrong = results.filter((result) => result && !result.bestCorrect).length;
    const lessonsDone = lessons.filter((lesson) => isCompleted(lesson, s.progress)).length;
    const times = results.flatMap((result) => (result?.bestCorrect && result.bestTimeSec !== null ? [result.bestTimeSec] : []));
    const points = scenarioPoints(scenarios, s.results) + lessonsDone;
    return [{
      category,
      scenarios,
      lessons,
      percent: percent(points, scenarios.length + lessons.length),
      solved,
      wrong,
      untried: scenarios.length - solved - wrong,
      lessonsDone,
      avgReactionSec: times.length ? Math.round((times.reduce((a, b) => a + b, 0) / times.length) * 10) / 10 : null,
      complete: solved === scenarios.length && lessonsDone === lessons.length,
    }];
  });
}

// ——— Evoluția în timp ———

export interface RoundPoint {
  /** Numărul rundei, de la 1 (cea mai veche). */
  index: number;
  percent: number;
  correct: number;
  total: number;
  finishedAt: string;
  categoryId: string | null;
}

/** Ultimele `limit` runde, de la cea mai veche la cea mai nouă. */
export function roundHistory(s: ProgressSnapshot, limit = 20): RoundPoint[] {
  const all = [...s.rounds].reverse().filter((round) => round.total > 0);
  const offset = Math.max(0, all.length - limit);
  return all.slice(offset).map((round, i) => ({
    index: offset + i + 1,
    percent: percent(round.correct, round.total),
    correct: round.correct,
    total: round.total,
    finishedAt: round.finishedAt,
    categoryId: round.categoryId,
  }));
}

// ——— Următorul pas (1–3 sfaturi, în ordinea importanței) ———

export interface Advice {
  id: string;
  icon: string;
  text: string;
  action: string;
  to: string;
}

export function nextSteps(s: ProgressSnapshot, limit = 3): Advice[] {
  const advice: Advice[] = [];
  const categories = byCategory(s);
  const practice = (category: Category) => `/categorii/${category.slug}/exerseaza`;

  // 1. Siguranța mai întâi: produse expirate în rucsac.
  const expired = expiryAlerts(s.plan).expired.length;
  if (expired > 0) {
    advice.push({
      id: 'kit-expired', icon: '⚠️', to: '/plan', action: 'Vezi rucsacul',
      text: expired === 1 ? 'Un produs din rucsacul de urgență a expirat. Înlocuiește-l.' : `${expired} produse din rucsacul de urgență au expirat. Înlocuiește-le.`,
    });
  }
  // 2. Scenariile greșite: acolo ai cel mai mult de învățat.
  const wrong = [...categories].sort((a, b) => b.wrong - a.wrong)[0];
  if (wrong && wrong.wrong > 0) {
    advice.push({
      id: 'retry', icon: '🔁', to: practice(wrong.category), action: 'Reia runda',
      text: wrong.wrong === 1
        ? `Ai un scenariu de reluat la „${wrong.category.title}”. Un răspuns corect îți crește scorul.`
        : `Ai ${wrong.wrong} scenarii de reluat la „${wrong.category.title}”. Un răspuns corect îți crește scorul.`,
    });
  }
  // 3. Scenarii neîncercate (contează cel mai mult în scor).
  const untried = [...categories].sort((a, b) => b.untried - a.untried)[0];
  if (untried && untried.untried > 0) {
    advice.push({
      id: 'untried', icon: '🎯', to: practice(untried.category), action: 'Începe runda',
      text: `Exersează scenariile din „${untried.category.title}”: ${untried.untried === 1 ? 'unul nu l-ai încercat încă' : `${untried.untried} nu le-ai încercat încă`}.`,
    });
  }
  // 4. Planul de urgență.
  const plan = s.plan ? planProgress(s.plan).total : 0;
  if (plan < 100) {
    advice.push({
      id: 'plan', icon: '🎒', to: '/plan', action: plan === 0 ? 'Începe planul' : 'Completează planul',
      text: plan === 0 ? 'Fă-ți Planul de urgență: contacte, punct de întâlnire și rucsac. Durează câteva minute.' : `Planul tău de urgență e completat ${plan}%. Ce lipsește îți arată chiar pagina Planului.`,
    });
  }
  // 5. Lecțiile neterminate.
  const lesson = s.lessons.find((item) => !isCompleted(item, s.progress));
  const lessonCategory = lesson && s.categories.find((category) => category.id === lesson.categoryId);
  if (lesson && lessonCategory) {
    advice.push({
      id: 'lesson', icon: '📖', to: `/categorii/${lessonCategory.slug}/${lesson.slug}`, action: 'Deschide lecția',
      text: `Termină lecția „${lesson.title}”: teoria te ajută la scenarii.`,
    });
  }
  return advice.slice(0, limit);
}

/** Mesajul de lângă scor: nu laudă un rezultat slab, spune cinstit unde ești. */
export function scoreMessage(total: number): { title: string; text: string } {
  if (total === 0) return { title: 'Hai să începem!', text: 'Încă nu ai exersat nimic. Primul pas durează două minute.' };
  if (total < 40) return { title: 'Ai făcut primii pași', text: 'Mai e drum până la „pregătit”, dar fiecare scenariu exersat contează.' };
  if (total < 80) return { title: 'Ești pe drumul cel bun', text: 'Ai o bază bună. Sfaturile de mai jos te duc mai departe.' };
  if (total < 100) return { title: 'Ești bine pregătit', text: 'Mai ai foarte puțin. Reia din când în când scenariile, ca reflexele să rămână proaspete.' };
  return { title: 'Pregătit 100%', text: 'Ai făcut tot ce există acum pe platformă. Revino când apar scenarii noi.' };
}
