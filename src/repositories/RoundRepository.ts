import type { RoundRecord } from '../types';
import { readJson, writeJson } from '../utils/storage';

const KEY = 'rounds';

function readAll(): RoundRecord[] {
  return readJson<RoundRecord[]>(KEY, []);
}

export const RoundRepository = {
  /** Rundele utilizatorului, cele mai recente primele. */
  getByUser(userId: string): RoundRecord[] {
    return readAll()
      .filter((round) => round.userId === userId)
      .sort((a, b) => b.finishedAt.localeCompare(a.finishedAt));
  },

  add(round: RoundRecord): void {
    writeJson(KEY, [...readAll(), round]);
  },
};
