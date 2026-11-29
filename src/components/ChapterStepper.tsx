import type { Chapter } from '../types';

interface ChapterStepperProps {
  chapters: Chapter[];
  current: number;
  onSelect: (index: number) => void;
  /** Indecșii capitolelor cu quiz-ul verificat (doar cu cont). */
  done?: ReadonlySet<number>;
}

export function ChapterStepper({ chapters, current, onSelect, done }: ChapterStepperProps) {
  return (
    <nav aria-label="Capitolele lecției">
      <ol className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible">
        {chapters.map((chapter, index) => {
          const active = index === current;
          const isDone = done?.has(index) ?? false;
          return (
            <li key={chapter.title} className="shrink-0">
              <button
                type="button"
                onClick={() => onSelect(index)}
                aria-current={active ? 'step' : undefined}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm transition ${
                  active ? 'bg-navy-900 text-white' : 'bg-white text-navy-800 hover:bg-navy-50'
                }`}
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                    active ? 'bg-accent-500 text-white' : isDone ? 'bg-emerald-100 text-emerald-800' : 'bg-navy-100 text-navy-800'
                  }`}
                >
                  {isDone ? <span aria-label="terminat">✓</span> : index + 1}
                </span>
                <span className="font-medium">{chapter.title}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
