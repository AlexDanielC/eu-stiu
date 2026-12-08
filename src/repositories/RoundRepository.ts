import type { RoundRecord } from '../types';
import { supabase } from '../lib/supabase';
import { cache, GUEST_ID, guestData, persist, rows } from './userData';

/** Câte runde păstrează varianta de test în browser (cele mai recente). */
const GUEST_ROUNDS_LIMIT = 200;

/**
 * Rundele terminate: cu cont, citite din memorie și salvate în Supabase (tabelul rounds);
 * fără cont (GUEST_ID), temporar în acest browser (etapa 6).
 */
export const RoundRepository = {
  /** Rundele utilizatorului, cele mai recente primele. */
  getByUser(userId: string): RoundRecord[] {
    const all = userId === GUEST_ID ? guestData.read().rounds : cache.rounds.filter((round) => round.userId === userId);
    return [...all].sort((a, b) => b.finishedAt.localeCompare(a.finishedAt));
  },

  add(round: RoundRecord): void {
    if (round.userId === GUEST_ID) {
      guestData.update((data) => ({ ...data, rounds: [round, ...data.rounds].slice(0, GUEST_ROUNDS_LIMIT) }));
      return;
    }
    cache.rounds = [round, ...cache.rounds];
    persist(`round:${round.id}`, () => supabase.from('rounds').insert(rows.roundTo(round)));
  },
};
