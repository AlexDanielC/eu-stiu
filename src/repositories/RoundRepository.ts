import type { RoundRecord } from '../types';
import { supabase } from '../lib/supabase';
import { cache, persist, rows } from './userData';

/** Rundele terminate: citite din memorie, salvate în Supabase (tabelul rounds). */
export const RoundRepository = {
  /** Rundele utilizatorului, cele mai recente primele. */
  getByUser(userId: string): RoundRecord[] {
    return cache.rounds
      .filter((round) => round.userId === userId)
      .sort((a, b) => b.finishedAt.localeCompare(a.finishedAt));
  },

  add(round: RoundRecord): void {
    cache.rounds = [round, ...cache.rounds];
    persist(`round:${round.id}`, () => supabase.from('rounds').insert(rows.roundTo(round)));
  },
};
