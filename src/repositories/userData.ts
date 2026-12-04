import type { LessonProgress, RoundRecord, ScenarioResult } from '../types';
import { supabase } from '../lib/supabase';

/**
 * Datele utilizatorului autentificat, ținute în memorie (decizia 23).
 *
 * La autentificare se încarcă o singură dată din Supabase (sunt puține: progres, rezultate, runde),
 * apoi paginile le citesc instant, ca înainte din localStorage. Orice salvare actualizează imediat
 * memoria și se trimite în fundal la Supabase. Dacă trimiterea eșuează, apare un avertisment (SyncBanner).
 */

interface Cache {
  userId: string | null;
  progress: LessonProgress[];
  results: ScenarioResult[];
  rounds: RoundRecord[];
  /** Planul de urgență, așa cum e salvat (JSON); null = contul nu are plan. Îl citește PlanRepository. */
  plan: unknown;
  /** Planul nu s-a putut încărca → nu-l suprascriem cu unul gol. */
  planFailed: boolean;
}

export const cache: Cache = { userId: null, progress: [], results: [], rounds: [], plan: null, planFailed: false };

// ——— Starea legăturii cu serverul (pentru avertisment) ———

export type SyncStatus = 'ok' | 'error';
let status: SyncStatus = 'ok';
const listeners = new Set<() => void>();

function setStatus(next: SyncStatus): void {
  if (status === next) return;
  status = next;
  listeners.forEach((listener) => listener());
}

export const syncStatus = {
  get: (): SyncStatus => status,
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  reset: (): void => setStatus('ok'),
};

/**
 * Salvările aceluiași rând (ex. progresul aceleiași lecții) pleacă la rând, una după alta:
 * altfel o salvare mai veche ar putea ajunge la server după una nouă și ar suprascrie-o.
 */
const queues = new Map<string, Promise<void>>();

/** Trimite o salvare în fundal, după cele anterioare cu aceeași cheie; o eroare aprinde avertismentul. */
export function persist(key: string, makeRequest: () => PromiseLike<{ error: unknown }>): void {
  const previous = queues.get(key) ?? Promise.resolve();
  const next = previous.then(() => send(makeRequest));
  queues.set(key, next);
  void next.finally(() => { if (queues.get(key) === next) queues.delete(key); });
}

function send(makeRequest: () => PromiseLike<{ error: unknown }>): Promise<void> {
  return Promise.resolve(makeRequest()).then(
    ({ error }) => {
      if (error) {
        console.error('Salvarea în baza de date a eșuat:', error);
        setStatus('error');
      } else setStatus('ok');
    },
    (error: unknown) => {
      console.error('Salvarea în baza de date a eșuat:', error);
      setStatus('error');
    },
  );
}

// ——— Rândurile din bază (snake_case) → tipurile aplicației (camelCase) ———

interface ProgressRow {
  user_id: string; lesson_id: string; done_blocks: string[]; quiz_scores: Record<string, number>;
  completed: boolean; attempts: number; last_attempt_at: string;
}
interface ResultRow {
  user_id: string; scenario_id: string; best_correct: boolean; best_time_sec: number | null;
  attempts: number; last_attempt_at: string;
}
interface RoundRow {
  id: string; user_id: string; category_id: string | null; total: number; correct: number; finished_at: string;
}

export const rows = {
  progressFrom: (r: ProgressRow): LessonProgress => ({
    userId: r.user_id, lessonId: r.lesson_id, doneBlocks: r.done_blocks, quizScores: r.quiz_scores,
    completed: r.completed, attempts: r.attempts, lastAttemptAt: r.last_attempt_at,
  }),
  progressTo: (p: LessonProgress): ProgressRow => ({
    user_id: p.userId, lesson_id: p.lessonId, done_blocks: p.doneBlocks, quiz_scores: p.quizScores,
    completed: p.completed, attempts: p.attempts, last_attempt_at: p.lastAttemptAt,
  }),
  resultFrom: (r: ResultRow): ScenarioResult => ({
    userId: r.user_id, scenarioId: r.scenario_id, bestCorrect: r.best_correct, bestTimeSec: r.best_time_sec,
    attempts: r.attempts, lastAttemptAt: r.last_attempt_at,
  }),
  resultTo: (s: ScenarioResult): ResultRow => ({
    user_id: s.userId, scenario_id: s.scenarioId, best_correct: s.bestCorrect, best_time_sec: s.bestTimeSec,
    attempts: s.attempts, last_attempt_at: s.lastAttemptAt,
  }),
  roundFrom: (r: RoundRow): RoundRecord => ({
    id: r.id, userId: r.user_id, categoryId: r.category_id, total: r.total, correct: r.correct, finishedAt: r.finished_at,
  }),
  roundTo: (r: RoundRecord): RoundRow => ({
    id: r.id, user_id: r.userId, category_id: r.categoryId, total: r.total, correct: r.correct, finished_at: r.finishedAt,
  }),
};

/** Încarcă toate datele utilizatorului. La eroare, memoria rămâne goală și apare avertismentul. */
export async function loadUserData(userId: string): Promise<void> {
  clearUserData();
  cache.userId = userId;
  const [progress, results, rounds, plan] = await Promise.all([
    supabase.from('lesson_progress').select('*').eq('user_id', userId),
    supabase.from('scenario_results').select('*').eq('user_id', userId),
    supabase.from('rounds').select('*').eq('user_id', userId).order('finished_at', { ascending: false }).limit(200),
    supabase.from('plans').select('data').eq('user_id', userId).maybeSingle(),
  ]);
  if (cache.userId !== userId) return; // între timp s-a schimbat contul
  const error = progress.error ?? results.error ?? rounds.error ?? plan.error;
  if (error) {
    console.error('Datele contului nu s-au putut încărca:', error);
    setStatus('error');
  }
  if (!progress.error) cache.progress = (progress.data as ProgressRow[]).map(rows.progressFrom);
  if (!results.error) cache.results = (results.data as ResultRow[]).map(rows.resultFrom);
  if (!rounds.error) cache.rounds = (rounds.data as RoundRow[]).map(rows.roundFrom);
  cache.plan = plan.error ? null : (plan.data as { data: unknown } | null)?.data ?? null;
  cache.planFailed = Boolean(plan.error);
  if (!error) setStatus('ok');
}

export function clearUserData(): void {
  cache.userId = null;
  cache.progress = [];
  cache.results = [];
  cache.rounds = [];
  cache.plan = null;
  cache.planFailed = false;
  setStatus('ok');
}
