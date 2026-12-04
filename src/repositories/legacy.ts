import { removeKey } from '../utils/storage';

/**
 * Decizia 25: conturile de test și progresul salvate în browser înainte de Supabase (etapa 5a)
 * se șterg la prima vizită după actualizare. Preferințele și conținutul (seed) rămân.
 */
const LEGACY_KEYS = ['users', 'session', 'lessonProgress', 'scenarioResults', 'rounds'] as const;

export function removeLegacyAccountData(): void {
  LEGACY_KEYS.forEach((key) => removeKey(key));
}
