import type { LessonProgress } from '../types';
import { supabase } from '../lib/supabase';
import { cache, persist, rows } from './userData';

/** Progresul la lecții: citit din memorie, salvat în Supabase (tabelul lesson_progress). */
export const ProgressRepository = {
  getByUser(userId: string): LessonProgress[] {
    return cache.progress.filter((progress) => progress.userId === userId);
  },

  get(userId: string, lessonId: string): LessonProgress | undefined {
    return cache.progress.find((progress) => progress.userId === userId && progress.lessonId === lessonId);
  },

  save(progress: LessonProgress): void {
    const others = cache.progress.filter((item) => !(item.userId === progress.userId && item.lessonId === progress.lessonId));
    cache.progress = [...others, progress];
    persist(`progress:${progress.lessonId}`, () => supabase.from('lesson_progress').upsert(rows.progressTo(progress)));
  },
};
