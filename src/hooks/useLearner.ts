import { GUEST_ID } from '../services/guestProgress';
import { useAuth } from './useAuth';

/**
 * Cine exersează: id-ul contului sau, fără cont, GUEST_ID (varianta de test, salvată temporar în browser).
 * `isGuest` = fără cont.
 */
export function useLearner(): { learnerId: string; isGuest: boolean } {
  const { user } = useAuth();
  return { learnerId: user?.id ?? GUEST_ID, isGuest: !user };
}
