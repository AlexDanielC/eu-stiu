import { Link, useParams } from 'react-router-dom';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { DifficultyBadge } from '../components/DifficultyBadge';
import { DraftBadge } from '../components/DraftBadge';
import { LessonCard } from '../components/LessonCard';
import { useLearner } from '../hooks/useLearner';
import { useScrollToHash } from '../hooks/useScrollToHash';
import { LessonRepository } from '../repositories/LessonRepository';
import { progressService } from '../services/progressService';
import { ROUND_SIZE, scenarioService, scenariosForCategory } from '../services/scenarioService';
import { pluralRo } from '../utils/format';
import { NotFoundPage } from './NotFoundPage';

export function CategoryPage() {
  const { categorySlug = '' } = useParams();
  const { learnerId } = useLearner();
  useScrollToHash(); // linkurile din căutare (#scenarii)
  const category = LessonRepository.getCategoryBySlug(categorySlug);

  if (!category) return <NotFoundPage />;

  const lessons = LessonRepository.getLessonsByCategory(category.id);
  const scenarios = scenariosForCategory(category.id);
  // Cu cont: din cont; fără cont: din varianta de test (browser).
  const completed = progressService.completedLessonIds(learnerId);
  const results = scenarioService.resultsByScenario(learnerId);
  const practiceTo = `/categorii/${category.slug}/exerseaza`;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <Breadcrumbs items={[{ label: 'Acasă', to: '/' }, { label: 'Categorii', to: '/categorii' }, { label: category.title }]} />

      <header className="mt-6 flex flex-col gap-4 rounded-3xl bg-navy-900 p-6 text-white sm:flex-row sm:items-center md:p-8">
        <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-navy-800 text-4xl" aria-hidden="true">
          {category.icon}
        </span>
        <div className="flex-1">
          <h1 className="text-3xl font-bold md:text-4xl">{category.title}</h1>
          <p className="mt-2 max-w-2xl text-navy-100">{category.description}</p>
        </div>
        {scenarios.length > 0 && (
          <a href="#scenarii" className="self-start rounded-xl border border-navy-500 px-4 py-2 text-sm font-semibold text-white hover:bg-navy-800 sm:self-center">
            Sari la scenarii ↓
          </a>
        )}
      </header>

      <section aria-labelledby="lectii-titlu">
        <h2 id="lectii-titlu" className="mt-10 text-xl font-bold text-navy-900">
          <span aria-hidden="true">📖 </span>Pregătește-te cu teoria
        </h2>
        {lessons.length > 0 ? (
          <ul className="mt-4 grid gap-4 md:grid-cols-2">
            {lessons.map((lesson) => (
              <li key={lesson.id}>
                <LessonCard lesson={lesson} category={category} completed={completed?.has(lesson.id) ?? false} />
              </li>
            ))}
          </ul>
        ) : (
          <EmptyBox text="Încă nu există lecții în această categorie." />
        )}
      </section>

      <section id="scenarii" aria-labelledby="scenarii-titlu" className="scroll-mt-24">
        <h2 id="scenarii-titlu" className="mt-12 text-xl font-bold text-navy-900">
          <span aria-hidden="true">🎯 </span>Exersează scenarii
        </h2>
        {scenarios.length > 0 ? (
          <div className="mt-4 rounded-3xl border border-navy-100 bg-white p-5 shadow-sm md:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-navy-800">
                Scenarii inspirate din viața reală: {pluralRo(scenarios.length, 'scenariu', 'scenarii')} în această categorie. O rundă are până la {ROUND_SIZE}, în ordine amestecată.
              </p>
              <Link to={practiceTo} className="shrink-0 rounded-xl bg-accent-700 px-6 py-3 text-center font-semibold text-white hover:bg-accent-600">
                Începe runda →
              </Link>
            </div>
            <ul className="mt-5 divide-y divide-navy-100">
              {scenarios.map((scenario) => {
                const result = results?.get(scenario.id);
                return (
                  <li key={scenario.id} className="flex flex-wrap items-center gap-2 py-3">
                    <span className="flex-1 font-medium text-navy-900">{scenario.title}</span>
                    <DifficultyBadge difficulty={scenario.difficulty} />
                    {scenario.isDraft && <span className="hidden sm:inline"><DraftBadge /></span>}
                    {result && (
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${result.bestCorrect ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                        {result.bestCorrect ? '✓ Rezolvat' : 'De reluat'}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ) : (
          <EmptyBox text="Scenariile pentru această categorie sunt în lucru." />
        )}
      </section>
    </div>
  );
}

function EmptyBox({ text }: { text: string }) {
  return (
    <div className="mt-4 rounded-2xl border border-dashed border-navy-200 bg-white p-8 text-center">
      <p className="font-semibold text-navy-900">{text}</p>
      <p className="mt-1 text-sm text-navy-700">Revino curând — lucrăm la ele.</p>
      <Link to="/categorii" className="mt-4 inline-block font-semibold text-accent-700 hover:underline">
        ← Vezi celelalte categorii
      </Link>
    </div>
  );
}
