import { supabase } from '../lib/supabase';
import { readJson, removeKey, writeJson } from '../utils/storage';
import { cache, persist } from './userData';

/**
 * Planul de urgență (deciziile 27–28):
 *  - cu cont: un rând în tabelul `plans` din Supabase (încărcat odată cu celelalte date ale contului);
 *  - fără cont (varianta de test): temporar în acest browser, până la crearea contului.
 * Datele se întorc „brute” (JSON); planService le verifică și completează forma.
 */

const GUEST_KEY = 'guestPlan';
/** Scrierile se grupează: un plan se modifică des (fiecare literă tastată), se trimite după o scurtă pauză. */
const SAVE_DELAY_MS = 700;

let pending: { userId: string; data: unknown } | null = null;
let timer: number | undefined;

function sendPending(): void {
  window.clearTimeout(timer);
  timer = undefined;
  if (!pending) return;
  const { userId, data } = pending;
  pending = null;
  persist('plan', () => supabase.from('plans').upsert({ user_id: userId, data, updated_at: new Date().toISOString() }));
}

// La ieșirea din pagină (tab închis, aplicație trecută în fundal pe telefon) se trimite imediat.
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') sendPending();
  });
}

export const PlanRepository = {
  // ——— Cont ———
  getAccountPlan(): unknown {
    return cache.plan;
  },

  /** Planul contului nu s-a putut încărca (ex. fără internet): nu-l înlocuim cu unul gol. */
  accountPlanFailed(): boolean {
    return cache.planFailed;
  },

  saveAccountPlan(userId: string, data: unknown): void {
    cache.plan = data;
    cache.planFailed = false;
    pending = { userId, data };
    window.clearTimeout(timer);
    timer = window.setTimeout(sendPending, SAVE_DELAY_MS);
  },

  /**
   * Mută planul de test în cont (decizia 28): se salvează imediat, iar copia din browser se șterge
   * DOAR după ce serverul confirmă. Dacă pagina se închide înainte, mutarea se reia la următoarea vizită.
   */
  moveGuestPlanToAccount(userId: string, data: unknown): void {
    cache.plan = data;
    cache.planFailed = false;
    persist('plan', async () => {
      const result = await supabase.from('plans').upsert({ user_id: userId, data, updated_at: new Date().toISOString() });
      if (!result.error) removeKey(GUEST_KEY);
      return result;
    });
  },

  /** Trimite imediat o salvare în așteptare (ex. înainte de ieșirea din cont). */
  flush(): void {
    sendPending();
  },

  deleteAccountPlan(userId: string): void {
    pending = null;
    window.clearTimeout(timer);
    cache.plan = null;
    persist('plan', () => supabase.from('plans').delete().eq('user_id', userId));
  },

  // ——— Fără cont ———
  getGuestPlan(): unknown {
    return readJson<unknown>(GUEST_KEY, null);
  },

  saveGuestPlan(data: unknown): void {
    writeJson(GUEST_KEY, data);
  },

  clearGuestPlan(): void {
    removeKey(GUEST_KEY);
  },
};
