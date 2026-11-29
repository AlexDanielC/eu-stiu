import type { Difficulty } from '../types';

export const difficultyLabels: Record<Difficulty, string> = {
  usor: 'Ușor',
  mediu: 'Mediu',
  avansat: 'Avansat',
};

/** Plural românesc: 1 lecție, 2–19 lecții, 20+ „de lecții” (cu excepția celor terminate în 01–19). */
export function pluralRo(count: number, one: string, many: string): string {
  if (count === 1) return `1 ${one}`;
  const rest = count % 100;
  if (count < 20 || (rest >= 1 && rest < 20)) return `${count} ${many}`;
  return `${count} de ${many}`;
}

/** Textul de conținut al unei categorii: „5 scenarii · 1 lecție”. */
export function formatContentCount(scenarios: number, lessons: number): string {
  const parts = [
    scenarios > 0 ? pluralRo(scenarios, 'scenariu', 'scenarii') : null,
    lessons > 0 ? pluralRo(lessons, 'lecție', 'lecții') : null,
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(' · ') : 'Încă nu există conținut';
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('ro-RO', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('ro-RO', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}
