import type { Difficulty } from '../types';

export const difficultyLabels: Record<Difficulty, string> = {
  usor: 'Ușor',
  mediu: 'Mediu',
  avansat: 'Avansat',
};

export function formatLessonCount(count: number): string {
  if (count === 0) return 'Nicio lecție încă';
  if (count === 1) return '1 lecție';
  const rest = count % 100;
  if (count < 20 || (rest >= 1 && rest < 20)) return `${count} lecții`;
  return `${count} de lecții`;
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('ro-RO', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}
