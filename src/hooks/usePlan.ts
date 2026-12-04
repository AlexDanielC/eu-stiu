import { useLayoutEffect, useSyncExternalStore } from 'react';
import { planStore, type PlanState } from '../services/planStore';
import { useAuth } from './useAuth';

/** Leagă planul de contul curent. Se folosește o singură dată, în Layout. */
export function usePlanSync(): void {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  useLayoutEffect(() => {
    planStore.attach(userId);
  }, [userId]);
}

/** Starea planului (se actualizează la orice modificare, oriunde în aplicație). */
export function usePlan(): PlanState {
  return useSyncExternalStore(planStore.subscribe, planStore.get);
}
