import type { LessonProgress } from '../types';
import { readJson, writeJson } from '../utils/storage';

const KEY = 'lessonProgress';

function readAll(): LessonProgress[] {
  return readJson<LessonProgress[]>(KEY, []);
}

export const ProgressRepository = {
  getByUser(userId: string): LessonProgress[] {
    return readAll().filter((progress) => progress.userId === userId);
  },

  get(userId: string, lessonId: string): LessonProgress | undefined {
    return readAll().find((progress) => progress.userId === userId && progress.lessonId === lessonId);
  },

  save(progress: LessonProgress): void {
    const others = readAll().filter((item) => !(item.userId === progress.userId && item.lessonId === progress.lessonId));
    writeJson(KEY, [...others, progress]);
  },
};
