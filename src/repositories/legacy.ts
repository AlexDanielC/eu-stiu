import { removeKey } from '../utils/storage';

/**
 * Decizia 25: conturile de test și progresul salvate în browser înainte de Supabase (etapa 5a)
 * se șterg la prima vizită după actualizare. Preferințele rămân.
 * Etapa 7: copia conținutului din proiect nu se mai ține în browser (se citește direct din site).
 */
const LEGACY_KEYS = [
  'users', 'session', 'lessonProgress', 'scenarioResults', 'rounds',
  'seedVersion', 'categories', 'lessons', 'scenarios',
] as const;

export function removeLegacyAccountData(): void {
  LEGACY_KEYS.forEach((key) => removeKey(key));
}
