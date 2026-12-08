import type { LessonProgress, ScenarioResult } from '../types';
import { AchievementRepository } from '../repositories/AchievementRepository';
import { ProgressRepository } from '../repositories/ProgressRepository';
import { RoundRepository } from '../repositories/RoundRepository';
import { ScenarioResultRepository } from '../repositories/ScenarioResultRepository';
import { cache, GUEST_ID, guestData, waitForSaves } from '../repositories/userData';

/**
 * Varianta de test pentru vizitatorii fără cont (etapa 6, ca la Planul meu — decizia 28):
 * rezultatele, lecțiile, rundele și insignele se păstrează temporar în browser, sub id-ul GUEST_ID.
 * La intrarea în cont se mută automat în cont, combinate cu ce avea deja contul (se păstrează rezultatul mai bun).
 */
export { GUEST_ID };

/** Cel mai bun dintre două rezultate la același scenariu: corect bate greșit, apoi cel mai rapid. */
function betterResult(a: ScenarioResult, b: ScenarioResult): ScenarioResult {
  if (a.bestCorrect !== b.bestCorrect) return a.bestCorrect ? a : b;
  if (!a.bestCorrect) return a;
  if (a.bestTimeSec === null) return b;
  if (b.bestTimeSec === null) return a;
  return a.bestTimeSec <= b.bestTimeSec ? a : b;
}

function mergeResult(userId: string, account: ScenarioResult | undefined, guest: ScenarioResult): ScenarioResult {
  const guestAsAccount = { ...guest, userId };
  if (!account) return guestAsAccount;
  const best = betterResult(account, guestAsAccount);
  return {
    ...best,
    userId,
    attempts: account.attempts + guest.attempts,
    lastAttemptAt: account.lastAttemptAt > guest.lastAttemptAt ? account.lastAttemptAt : guest.lastAttemptAt,
  };
}

function mergeProgress(userId: string, account: LessonProgress | undefined, guest: LessonProgress): LessonProgress {
  if (!account) return { ...guest, userId };
  const quizScores = { ...account.quizScores };
  Object.entries(guest.quizScores ?? {}).forEach(([id, score]) => { quizScores[id] = Math.max(score, quizScores[id] ?? 0); });
  return {
    userId,
    lessonId: account.lessonId,
    doneBlocks: [...new Set([...(account.doneBlocks ?? []), ...(guest.doneBlocks ?? [])])],
    quizScores,
    completed: account.completed || guest.completed,
    attempts: account.attempts + guest.attempts,
    lastAttemptAt: account.lastAttemptAt > guest.lastAttemptAt ? account.lastAttemptAt : guest.lastAttemptAt,
  };
}

/**
 * Mută progresul din varianta de test în cont. Copia din browser se șterge DOAR după ce serverul confirmă
 * toate salvările; dacă ceva eșuează, mutarea se reia la următoarea intrare (rezultatele se combină, deci nu se dublează
 * nimic, cu excepția numărului de încercări). Nu face nimic dacă datele contului nu s-au putut încărca.
 */
export async function moveGuestProgressToAccount(userId: string): Promise<void> {
  if (guestData.isEmpty() || cache.userId !== userId || cache.loadFailed) return;
  const guest = guestData.read();
  guest.results.forEach((result) => {
    ScenarioResultRepository.save(mergeResult(userId, ScenarioResultRepository.get(userId, result.scenarioId), result));
  });
  guest.progress.forEach((progress) => {
    ProgressRepository.save(mergeProgress(userId, ProgressRepository.get(userId, progress.lessonId), progress));
  });
  const knownRounds = new Set(RoundRepository.getByUser(userId).map((round) => round.id));
  guest.rounds.filter((round) => !knownRounds.has(round.id)).reverse().forEach((round) => RoundRepository.add({ ...round, userId }));
  guest.achievements.forEach((achievement) => AchievementRepository.add({ ...achievement, userId }));
  if (await waitForSaves()) guestData.clear();
}
