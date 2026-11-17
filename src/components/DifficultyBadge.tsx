import type { Difficulty } from '../types';
import { difficultyLabels } from '../utils/format';

const styles: Record<Difficulty, string> = {
  usor: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  mediu: 'bg-amber-50 text-amber-800 border-amber-200',
  avansat: 'bg-rose-50 text-rose-800 border-rose-200',
};

export function DifficultyBadge({ difficulty }: { difficulty: Difficulty }) {
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${styles[difficulty]}`}>
      {difficultyLabels[difficulty]}
    </span>
  );
}
