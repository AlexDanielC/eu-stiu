import { Link } from 'react-router-dom';
import type { Category } from '../types';
import { formatContentCount } from '../utils/format';

interface CategoryCardProps {
  category: Category;
  lessonCount: number;
  scenarioCount: number;
  /** null = fără cont (progresul nu se afișează). */
  completedLessons: number | null;
  /** Nivelul titlului: 2 sub un h1 (pagina Categorii), 3 sub un h2 (Home). */
  headingLevel?: 2 | 3;
}

export function CategoryCard({ category, lessonCount, scenarioCount, completedLessons, headingLevel = 3 }: CategoryCardProps) {
  const Heading = headingLevel === 2 ? 'h2' : 'h3';
  return (
    <Link
      to={`/categorii/${category.slug}`}
      className="group flex h-full flex-col rounded-2xl border border-navy-100 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-accent-400 hover:shadow-md"
    >
      <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-navy-50 text-2xl" aria-hidden="true">
        {category.icon}
      </span>
      <Heading className="mt-4 text-lg font-bold text-navy-900 group-hover:text-accent-700">{category.title}</Heading>
      <p className="mt-2 flex-1 text-sm leading-relaxed text-navy-700">{category.description}</p>
      {completedLessons !== null && lessonCount > 0 && (
        <p className="mt-3 text-xs font-semibold text-emerald-800">
          {completedLessons === lessonCount ? '✓ ' : ''}
          {completedLessons} din {lessonCount} {lessonCount === 1 ? 'lecție terminată' : 'lecții terminate'}
        </p>
      )}
      <p className="mt-4 text-sm font-semibold text-accent-700">
        {formatContentCount(scenarioCount, lessonCount)} <span aria-hidden="true">→</span>
      </p>
    </Link>
  );
}
