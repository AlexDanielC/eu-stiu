import type { LessonProgress } from '../types';
import { supabase } from '../lib/supabase';
import { cache, GUEST_ID, guestData, persist, rows } from './userData';

/**
 * Progresul la lecții: cu cont, citit din memorie și salvat în Supabase (tabelul lesson_progress);
 * fără cont (GUEST_ID), temporar în acest browser (etapa 6).
 */
function list(userId: string): LessonProgress[] {
  return userId === GUEST_ID ? guestData.read().progress : cache.progress.filter((progress) => progress.userId === userId);
}

export const ProgressRepository = {
  getByUser(userId: string): LessonProgress[] {
    return list(userId);
  },

  get(userId: string, lessonId: string): LessonProgress | undefined {
    return list(userId).find((progress) => progress.lessonId === lessonId);
  },

  save(progress: LessonProgress): void {
    const same = (item: LessonProgress) => item.userId === progress.userId && item.lessonId === progress.lessonId;
    if (progress.userId === GUEST_ID) {
      guestData.update((data) => ({ ...data, progress: [...data.progress.filter((item) => !same(item)), progress] }));
      return;
    }
    cache.progress = [...cache.progress.filter((item) => !same(item)), progress];
    persist(`progress:${progress.lessonId}`, () => supabase.from('lesson_progress').upsert(rows.progressTo(progress)));
  },
};
