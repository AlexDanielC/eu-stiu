import { Link, useParams } from 'react-router-dom';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { LessonCard } from '../components/LessonCard';
import { LessonRepository } from '../repositories/LessonRepository';
import { NotFoundPage } from './NotFoundPage';

export function CategoryPage() {
  const { categorySlug = '' } = useParams();
  const category = LessonRepository.getCategoryBySlug(categorySlug);

  if (!category) return <NotFoundPage />;

  const lessons = LessonRepository.getLessonsByCategory(category.id);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <Breadcrumbs items={[{ label: 'Acasă', to: '/' }, { label: 'Categorii', to: '/categorii' }, { label: category.title }]} />

      <header className="mt-6 flex flex-col gap-4 rounded-3xl bg-navy-900 p-6 text-white sm:flex-row sm:items-center md:p-8">
        <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-navy-800 text-4xl" aria-hidden="true">
          {category.icon}
        </span>
        <div>
          <h1 className="text-3xl font-bold md:text-4xl">{category.title}</h1>
          <p className="mt-2 max-w-2xl text-navy-100">{category.description}</p>
        </div>
      </header>

      <h2 className="mt-10 text-xl font-bold text-navy-900">Lecții</h2>
      {lessons.length > 0 ? (
        <ul className="mt-4 grid gap-4 md:grid-cols-2">
          {lessons.map((lesson) => (
            <li key={lesson.id}>
              <LessonCard lesson={lesson} category={category} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-4 rounded-2xl border border-dashed border-navy-200 bg-white p-8 text-center">
          <p className="font-semibold text-navy-900">Încă nu există lecții în această categorie.</p>
          <p className="mt-1 text-sm text-navy-700">Revino curând — lucrăm la ele.</p>
          <Link to="/categorii" className="mt-4 inline-block font-semibold text-accent-700 hover:underline">
            ← Vezi celelalte categorii
          </Link>
        </div>
      )}
    </div>
  );
}
