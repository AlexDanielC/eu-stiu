import type { Lesson, LessonProgress } from '../types';
import { interactiveBlockIds } from '../blocks/interactive';
import { ProgressRepository } from '../repositories/ProgressRepository';

/**
 * Progresul la lecții (doar cu cont), pe blocuri (etapa 4): o lecție e terminată când toate
 * blocurile ei interactive sunt terminate (quiz verificat, ordine găsită/arătată,
 * cartonașe răspunse, pericole găsite/arătate). Imaginea adnotată nu contează.
 */

/** Progres salvat în formatul vechi (etapa 3, pe capitole) → formatul nou. Lecțiile terminate rămân terminate. */
function normalize(progress: LessonProgress): LessonProgress {
  return {
    ...progress,
    doneBlocks: Array.isArray(progress.doneBlocks) ? progress.doneBlocks : [],
    quizScores: progress.quizScores ?? {},
  };
}

export function isLessonComplete(lesson: Lesson, doneBlocks: Iterable<string>): boolean {
  const done = new Set(doneBlocks);
  const required = interactiveBlockIds(lesson);
  return required.length > 0 && required.every((id) => done.has(id));
}

export const progressService = {
  get(userId: string, lessonId: string): LessonProgress | undefined {
    const progress = ProgressRepository.get(userId, lessonId);
    return progress ? normalize(progress) : undefined;
  },

  /** Marchează un bloc ca terminat; pentru quiz păstrează cel mai bun scor. */
  recordBlock(userId: string, lesson: Lesson, blockId: string, score?: number): LessonProgress {
    const previous = this.get(userId, lesson.id);
    const doneBlocks = previous?.doneBlocks.includes(blockId) ? previous.doneBlocks : [...(previous?.doneBlocks ?? []), blockId];
    const quizScores = { ...(previous?.quizScores ?? {}) };
    if (score !== undefined) quizScores[blockId] = Math.max(score, quizScores[blockId] ?? 0);
    const progress: LessonProgress = {
      userId,
      lessonId: lesson.id,
      doneBlocks,
      quizScores,
      completed: (previous?.completed ?? false) || isLessonComplete(lesson, doneBlocks),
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
      .map(normalize)
      .sort((a, b) => b.lastAttemptAt.localeCompare(a.lastAttemptAt));
  },
};
