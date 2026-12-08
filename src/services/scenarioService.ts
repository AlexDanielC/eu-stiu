import type { RoundRecord, Scenario, ScenarioAnswer, ScenarioResult } from '../types';
import { RoundRepository } from '../repositories/RoundRepository';
import { ScenarioRepository } from '../repositories/ScenarioRepository';
import { ScenarioResultRepository } from '../repositories/ScenarioResultRepository';
import { generateId } from '../utils/crypto';
import { shuffle } from '../utils/random';

export const DEFAULT_TIME_LIMIT_SEC = 30;
export const ROUND_SIZE = 5;
/** Pragurile de avertizare ale cronometrului (secunde rămase). */
export const WARNING_AT_SEC = 30;
export const DANGER_AT_SEC = 5;

export function timeLimitOf(scenario: Scenario): number {
  return scenario.timeLimitSec ?? DEFAULT_TIME_LIMIT_SEC;
}

export function correctIndexOf(scenario: Scenario): number {
  return scenario.options.findIndex((option) => option.isCorrect);
}

/** Un scenariu e valid dacă are 3–4 variante, exact una corectă, și cel puțin o sursă. */
export function isValidScenario(scenario: Scenario): boolean {
  const correct = scenario.options.filter((option) => option.isCorrect).length;
  return scenario.options.length >= 3 && scenario.options.length <= 4 && correct === 1 && scenario.sources.length > 0;
}

/** Ordinea în care se afișează variantele (indecși din lista originală), amestecată la fiecare încercare. */
export function shuffledOptionOrder(scenario: Scenario): number[] {
  return shuffle(scenario.options.map((_, index) => index));
}

/** Rundă: până la ROUND_SIZE scenarii valide, amestecate. */
export function buildRound(pool: Scenario[], size = ROUND_SIZE): Scenario[] {
  return shuffle(pool.filter(isValidScenario)).slice(0, size);
}

export function scenariosForCategory(categoryId: string | null): Scenario[] {
  const all = categoryId ? ScenarioRepository.getByCategory(categoryId) : ScenarioRepository.getAll();
  return all.filter(isValidScenario);
}

/** Corect bate greșit; între două corecte câștigă cel mai rapid. */
function isBetter(answer: ScenarioAnswer, previous: ScenarioResult): boolean {
  if (answer.isCorrect !== previous.bestCorrect) return answer.isCorrect;
  if (!answer.isCorrect) return false;
  return previous.bestTimeSec === null || answer.timeTakenSec < previous.bestTimeSec;
}

export const scenarioService = {
  /**
   * Salvează răspunsul (doar cel mai bun rezultat per scenariu). Cu cont: în cont; fără cont (GUEST_ID): în browser.
   * Întoarce true dacă un scenariu greșit înainte a fost acum rezolvat corect (insigna „Nu renunț”).
   */
  recordAnswer(userId: string, answer: ScenarioAnswer): boolean {
    const now = new Date().toISOString();
    const previous = ScenarioResultRepository.get(userId, answer.scenarioId);
    const timeSec = answer.chosenIndex === null ? null : answer.timeTakenSec;
    if (!previous) {
      ScenarioResultRepository.save({
        userId, scenarioId: answer.scenarioId, bestCorrect: answer.isCorrect, bestTimeSec: timeSec, attempts: 1, lastAttemptAt: now,
      });
      return false;
    }
    const better = isBetter(answer, previous);
    ScenarioResultRepository.save({
      ...previous,
      bestCorrect: better ? answer.isCorrect : previous.bestCorrect,
      bestTimeSec: better ? timeSec : previous.bestTimeSec,
      attempts: previous.attempts + 1,
      lastAttemptAt: now,
    });
    return !previous.bestCorrect && answer.isCorrect;
  },

  /** Salvează rândul scurt al unei runde terminate. */
  recordRound(userId: string, categoryId: string | null, answers: ScenarioAnswer[]): RoundRecord {
    const round: RoundRecord = {
      id: generateId(),
      userId,
      categoryId,
      total: answers.length,
      correct: answers.filter((answer) => answer.isCorrect).length,
      finishedAt: new Date().toISOString(),
    };
    RoundRepository.add(round);
    return round;
  },

  resultsByScenario(userId: string): Map<string, ScenarioResult> {
    return new Map(ScenarioResultRepository.getByUser(userId).map((result) => [result.scenarioId, result]));
  },

  recentRounds(userId: string, limit = 5): RoundRecord[] {
    return RoundRepository.getByUser(userId).slice(0, limit);
  },
};
