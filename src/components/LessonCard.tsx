import { Link } from 'react-router-dom';
import type { Category, Lesson } from '../types';
import { DifficultyBadge } from './DifficultyBadge';
import { DraftBadge } from './DraftBadge';

export function LessonCard({ lesson, category, completed = false }: { lesson: Lesson; category: Category; completed?: boolean }) {
  return (
    <Link
      to={`/categorii/${category.slug}/${lesson.slug}`}
      className="group block rounded-2xl border border-navy-100 bg-white p-5 shadow-sm transition hover:border-accent-400 hover:shadow-md"
    >
      <div className="flex flex-wrap items-center gap-2 text-xs text-navy-500">
        <DifficultyBadge difficulty={lesson.difficulty} />
        <span>⏱ {lesson.durationMin} min</span>
        <span>· {lesson.chapters.length} capitole</span>
        {lesson.isDraft && <DraftBadge text="Lecție de test" />}
        {completed && (
          <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-semibold text-emerald-800">✓ Terminată</span>
        )}
      </div>
      <h3 className="mt-3 text-lg font-bold text-navy-900 group-hover:text-accent-700">{lesson.title}</h3>
      <p className="mt-1 text-sm leading-relaxed text-navy-700">{lesson.summary}</p>
      <p className="mt-3 text-sm font-semibold text-accent-700">
        {completed ? 'Recitește lecția' : 'Începe lecția'} <span aria-hidden="true">→</span>
      </p>
    </Link>
  );
}
