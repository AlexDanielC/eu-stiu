import type { ScenarioResult } from '../types';
import { supabase } from '../lib/supabase';
import { cache, GUEST_ID, guestData, persist, rows } from './userData';

/**
 * Cel mai bun rezultat la fiecare scenariu: cu cont, citit din memorie și salvat în Supabase
 * (tabelul scenario_results); fără cont (GUEST_ID), temporar în acest browser (etapa 6).
 */
function list(userId: string): ScenarioResult[] {
  return userId === GUEST_ID ? guestData.read().results : cache.results.filter((result) => result.userId === userId);
}

export const ScenarioResultRepository = {
  getByUser(userId: string): ScenarioResult[] {
    return list(userId);
  },

  get(userId: string, scenarioId: string): ScenarioResult | undefined {
    return list(userId).find((result) => result.scenarioId === scenarioId);
  },

  save(result: ScenarioResult): void {
    const same = (item: ScenarioResult) => item.userId === result.userId && item.scenarioId === result.scenarioId;
    if (result.userId === GUEST_ID) {
      guestData.update((data) => ({ ...data, results: [...data.results.filter((item) => !same(item)), result] }));
      return;
    }
    cache.results = [...cache.results.filter((item) => !same(item)), result];
    persist(`result:${result.scenarioId}`, () => supabase.from('scenario_results').upsert(rows.resultTo(result)));
  },
};
