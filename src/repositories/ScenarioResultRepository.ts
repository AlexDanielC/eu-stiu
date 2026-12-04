import type { ScenarioResult } from '../types';
import { supabase } from '../lib/supabase';
import { cache, persist, rows } from './userData';

/** Cel mai bun rezultat la fiecare scenariu: citit din memorie, salvat în Supabase (tabelul scenario_results). */
export const ScenarioResultRepository = {
  getByUser(userId: string): ScenarioResult[] {
    return cache.results.filter((result) => result.userId === userId);
  },

  get(userId: string, scenarioId: string): ScenarioResult | undefined {
    return cache.results.find((result) => result.userId === userId && result.scenarioId === scenarioId);
  },

  save(result: ScenarioResult): void {
    const others = cache.results.filter((item) => !(item.userId === result.userId && item.scenarioId === result.scenarioId));
    cache.results = [...others, result];
    persist(`result:${result.scenarioId}`, () => supabase.from('scenario_results').upsert(rows.resultTo(result)));
  },
};
