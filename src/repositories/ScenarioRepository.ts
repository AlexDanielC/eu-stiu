import type { Scenario } from '../types';
import { contentStore } from './contentStore';

/** Scenariile site-ului: din proiect + publicate din editor (vezi contentStore.ts). */
function readScenarios(): Scenario[] {
  return contentStore.scenarios();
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
