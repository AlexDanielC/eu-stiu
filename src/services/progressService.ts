import type { Lesson, LessonProgress } from '../types';
import { ProgressRepository } from '../repositories/ProgressRepository';

/**
 * Progresul la lecții (doar cu cont). O lecție e terminată când quiz-ul fiecărui capitol
 * care are quiz a fost verificat cel puțin o dată (se poate face în zile diferite).
 * În etapa 4 (blocuri) regula se extinde la toate blocurile interactive.
 */
function chaptersWithQuiz(lesson: Lesson): number[] {
  return lesson.chapters.flatMap((chapter, index) => (chapter.quiz.length > 0 ? [index] : []));
}

export const progressService = {
  get(userId: string, lessonId: string): LessonProgress | undefined {
    return ProgressRepository.get(userId, lessonId);
  },

  recordChapterQuiz(userId: string, lesson: Lesson, chapterIndex: number, score: number): LessonProgress {
    const previous = ProgressRepository.get(userId, lesson.id);
    const chapterScores = { ...(previous?.chapterScores ?? {}) };
    chapterScores[chapterIndex] = Math.max(score, chapterScores[chapterIndex] ?? 0);
    const completed = chaptersWithQuiz(lesson).every((index) => index in chapterScores);
    const progress: LessonProgress = {
      userId,
      lessonId: lesson.id,
      chapterScores,
      completed,
      bestScore: Object.values(chapterScores).reduce((sum, value) => sum + value, 0),
      attempts: (previous?.attempts ?? 0) + 1,
      lastAttemptAt: new Date().toISOString(),
    };
    ProgressRepository.save(progress);
    return progress;
  },

  completedLessonIds(userId: string): Set<string> {
    return new Set(ProgressRepository.getByUser(userId).filter((p) => p.completed).map((p) => p.lessonId));
  },

  completedList(userId: string): LessonProgress[] {
    return ProgressRepository.getByUser(userId)
      .filter((progress) => progress.completed)
      .sort((a, b) => b.lastAttemptAt.localeCompare(a.lastAttemptAt));
  },
};
