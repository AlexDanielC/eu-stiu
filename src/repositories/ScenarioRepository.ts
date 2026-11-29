import type { Scenario } from '../types';
import { readJson } from '../utils/storage';
import { ensureSeeded, SEED_KEYS, seedData } from './seed';

function readScenarios(): Scenario[] {
  ensureSeeded();
  return readJson<Scenario[]>(SEED_KEYS.scenarios, seedData.scenarios);
}

export const ScenarioRepository = {
  getAll(): Scenario[] {
    return readScenarios();
  },

  getByCategory(categoryId: string): Scenario[] {
    return readScenarios().filter((scenario) => scenario.categoryId === categoryId);
  },

  countByCategory(categoryId: string): number {
    return this.getByCategory(categoryId).length;
  },

  getById(id: string): Scenario | undefined {
    return readScenarios().find((scenario) => scenario.id === id);
  },
};
