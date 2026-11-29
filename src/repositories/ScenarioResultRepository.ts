import type { ScenarioResult } from '../types';
import { readJson, writeJson } from '../utils/storage';

const KEY = 'scenarioResults';

function readAll(): ScenarioResult[] {
  return readJson<ScenarioResult[]>(KEY, []);
}

export const ScenarioResultRepository = {
  getByUser(userId: string): ScenarioResult[] {
    return readAll().filter((result) => result.userId === userId);
  },

  get(userId: string, scenarioId: string): ScenarioResult | undefined {
    return readAll().find((result) => result.userId === userId && result.scenarioId === scenarioId);
  },

  save(result: ScenarioResult): void {
    const others = readAll().filter((item) => !(item.userId === result.userId && item.scenarioId === result.scenarioId));
    writeJson(KEY, [...others, result]);
  },
};
