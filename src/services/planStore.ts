import type { Plan } from '../types/plan';
import { PlanRepository } from '../repositories/PlanRepository';
import { createEmptyPlan, hasContent, normalizePlan, samePlan } from './planService';

/**
 * Starea Planului de urgență, comună pentru toată aplicația (pagina Planului, punctul roșu din meniu).
 *
 *  - Fără cont: planul de test din browser (decizia 28).
 *  - Cu cont: planul din cont (decizia 27). La intrarea în cont, un plan de test început se mută automat
 *    în cont; dacă și contul are deja un plan, utilizatorul alege pe care îl păstrează (`conflict`).
 */

export interface PlanState {
  /** null = încă nu s-a început niciun plan (se creează la prima modificare). */
  plan: Plan | null;
  mode: 'guest' | 'account';
  /** Planul de test găsit la intrarea în cont, când contul avea deja un plan. */
  conflict: Plan | null;
  /** Planul contului nu s-a putut încărca: pagina arată un mesaj în loc de un plan gol. */
  unavailable: boolean;
}

let state: PlanState = { plan: null, mode: 'guest', conflict: null, unavailable: false };
let attachedTo: string | null | undefined;
const listeners = new Set<() => void>();

function emit(next: PlanState): void {
  state = next;
  listeners.forEach((listener) => listener());
}

function save(userId: string | null, plan: Plan | null): void {
  if (userId) {
    if (plan) PlanRepository.saveAccountPlan(userId, plan);
    else PlanRepository.deleteAccountPlan(userId);
  } else if (plan) PlanRepository.saveGuestPlan(plan);
  else PlanRepository.clearGuestPlan();
}

export const planStore = {
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },

  get: (): PlanState => state,

  /** Leagă starea de contul curent (null = fără cont). Se apelează la fiecare schimbare de cont. */
  attach(userId: string | null): void {
    if (attachedTo === userId) return;
    attachedTo = userId;
    const guest = normalizePlan(PlanRepository.getGuestPlan());
    const guestHasContent = guest !== null && hasContent(guest);

    if (!userId) {
      emit({ plan: guest, mode: 'guest', conflict: null, unavailable: false });
      return;
    }
    if (PlanRepository.accountPlanFailed()) {
      emit({ plan: null, mode: 'account', conflict: null, unavailable: true });
      return;
    }
    const account = normalizePlan(PlanRepository.getAccountPlan());
    if (guestHasContent && !account) {
      // Planul de test devine planul contului (decizia 28); copia din browser se șterge după confirmarea serverului.
      PlanRepository.moveGuestPlanToAccount(userId, guest);
      emit({ plan: guest, mode: 'account', conflict: null, unavailable: false });
      return;
    }
    // Plan de test gol sau identic cu cel din cont (mutare întreruptă) → nu e nimic de ales.
    const conflict = guestHasContent && account && guest && !samePlan(guest, account) ? guest : null;
    if (!conflict) PlanRepository.clearGuestPlan();
    emit({ plan: account, mode: 'account', conflict, unavailable: false });
  },

  /** Modifică planul (îl creează, dacă nu există) și îl salvează. */
  update(change: (plan: Plan) => Plan): void {
    if (state.unavailable) return;
    const next = { ...change(state.plan ?? createEmptyPlan()), updatedAt: new Date().toISOString() };
    save(state.mode === 'account' ? attachedTo ?? null : null, next);
    emit({ ...state, plan: next });
  },

  /** „Șterge tot planul”: definitiv, din cont sau din browser. */
  clear(): void {
    save(state.mode === 'account' ? attachedTo ?? null : null, null);
    emit({ ...state, plan: null });
  },

  /** Alegerea la conflict: păstrează planul din cont sau îl înlocuiește cu planul de test. */
  resolveConflict(keep: 'account' | 'guest'): void {
    if (!state.conflict || !attachedTo) return;
    const plan = keep === 'guest' ? state.conflict : state.plan;
    if (keep === 'guest') save(attachedTo, plan);
    PlanRepository.clearGuestPlan();
    emit({ ...state, plan, conflict: null });
  },

  /** La ieșirea din cont: trimite salvarea în așteptare. */
  flush(): void {
    PlanRepository.flush();
  },
};
