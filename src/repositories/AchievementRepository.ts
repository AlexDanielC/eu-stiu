import type { Achievement } from '../types';
import { supabase } from '../lib/supabase';
import { cache, GUEST_ID, guestData, persist, rows } from './userData';

/**
 * Insignele câștigate (etapa 6): cu cont, în memorie + Supabase (tabelul achievements, supabase/003-insigne.sql);
 * fără cont (GUEST_ID), temporar în acest browser. O insignă se adaugă o singură dată și nu se mai pierde.
 */
export const AchievementRepository = {
  getByUser(userId: string): Achievement[] {
    return userId === GUEST_ID ? guestData.read().achievements : cache.achievements.filter((item) => item.userId === userId);
  },

  add(achievement: Achievement): void {
    if (this.getByUser(achievement.userId).some((item) => item.badgeId === achievement.badgeId)) return;
    if (achievement.userId === GUEST_ID) {
      guestData.update((data) => ({ ...data, achievements: [...data.achievements, achievement] }));
      return;
    }
    cache.achievements = [...cache.achievements, achievement];
    persist(`achievement:${achievement.badgeId}`, () =>
      supabase.from('achievements').upsert(rows.achievementTo(achievement), { onConflict: 'user_id,badge_id', ignoreDuplicates: true }));
  },
};
