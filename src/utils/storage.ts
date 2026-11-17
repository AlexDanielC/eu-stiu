/**
 * Acces de nivel jos la localStorage. Folosit EXCLUSIV din src/repositories.
 * Toate citirile/scrierile sunt protejate: în modul privat sau cu stocarea blocată,
 * aplicația continuă să funcționeze (fără persistență).
 */

const PREFIX = 'eustiu.';

export function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(PREFIX + key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

export function writeJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // stocare indisponibilă sau plină — ignorăm, datele rămân doar în memorie
  }
}

export function removeKey(key: string): void {
  try {
    window.localStorage.removeItem(PREFIX + key);
  } catch {
    // ignorăm
  }
}
