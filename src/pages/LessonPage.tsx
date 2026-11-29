import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { ChapterStepper } from '../components/ChapterStepper';
import { ChapterView } from '../components/ChapterView';
import { DifficultyBadge } from '../components/DifficultyBadge';
import { Disclaimer } from '../components/Disclaimer';
import { SourceList } from '../components/SourceList';
import { LessonRepository } from '../repositories/LessonRepository';
import { formatDate } from '../utils/format';
import { NotFoundPage } from './NotFoundPage';

export function LessonPage() {
  const { categorySlug = '', lessonSlug = '' } = useParams();
  const [current, setCurrent] = useState(0);

  const category = LessonRepository.getCategoryBySlug(categorySlug);
  const lesson = LessonRepository.getLessonBySlug(lessonSlug);

  if (!category || !lesson || lesson.categoryId !== category.id) return <NotFoundPage />;

  const chapter = lesson.chapters[current];
  const total = lesson.chapters.length;

  function goTo(index: number) {
    setCurrent(index);
    document.getElementById('capitol-curent')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <Breadcrumbs
        items={[
          { label: 'Acasă', to: '/' },
          { label: 'Categorii', to: '/categorii' },
          { label: category.title, to: `/categorii/${category.slug}` },
          { label: lesson.title },
        ]}
      />

      <header className="mt-6 max-w-3xl">
        <div className="flex flex-wrap items-center gap-3 text-sm text-navy-500">
          <DifficultyBadge difficulty={lesson.difficulty} />
          <span>⏱ {lesson.durationMin} min</span>
          <span>· {total} capitole</span>
        </div>
        <h1 className="mt-3 text-3xl font-extrabold text-navy-900 md:text-4xl">{lesson.title}</h1>
        <p className="mt-3 text-lg leading-relaxed text-navy-700">{lesson.summary}</p>
      </header>

      <div className="mt-8 grid gap-8 lg:grid-cols-[260px_1fr]">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <ChapterStepper chapters={lesson.chapters} current={current} onSelect={goTo} />
        </aside>

        <div id="capitol-curent" className="min-w-0 scroll-mt-24 space-y-10">
          {chapter && <ChapterView chapter={chapter} index={current} total={total} />}

          <div className="flex flex-wrap justify-between gap-3 border-t border-navy-100 pt-6">
            <button
              type="button"
              onClick={() => goTo(current - 1)}
              disabled={current === 0}
              className="rounded-xl border border-navy-200 bg-white px-5 py-2.5 font-semibold text-navy-800 hover:bg-navy-50 disabled:invisible"
            >
              ← Capitolul anterior
            </button>
            {current < total - 1 && (
              <button
                type="button"
                onClick={() => goTo(current + 1)}
                className="rounded-xl bg-navy-900 px-5 py-2.5 font-semibold text-white hover:bg-navy-700"
              >
                Capitolul următor →
              </button>
            )}
          </div>

          <SourceList sources={lesson.sources} />
          <Disclaimer />
          <p className="text-sm text-navy-500">Actualizat la {formatDate(lesson.updatedAt)}.</p>
        </div>
      </div>
    </div>
  );
}
