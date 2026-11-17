import { Link } from 'react-router-dom';
import type { Category } from '../types';
import { formatLessonCount } from '../utils/format';

export function CategoryCard({ category, lessonCount }: { category: Category; lessonCount: number }) {
  return (
    <Link
      to={`/categorii/${category.slug}`}
      className="group flex h-full flex-col rounded-2xl border border-navy-100 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-accent-400 hover:shadow-md"
    >
      <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-navy-50 text-2xl" aria-hidden="true">
        {category.icon}
      </span>
      <h3 className="mt-4 text-lg font-bold text-navy-900 group-hover:text-accent-700">{category.title}</h3>
      <p className="mt-2 flex-1 text-sm leading-relaxed text-navy-700">{category.description}</p>
      <p className="mt-4 text-sm font-semibold text-accent-700">
        {formatLessonCount(lessonCount)} <span aria-hidden="true">→</span>
      </p>
    </Link>
  );
}
