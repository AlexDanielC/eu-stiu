import { useLayoutEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import type { Lesson } from '../types';
import { interactiveBlockIds } from '../blocks/registry';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { ChapterStepper } from '../components/ChapterStepper';
import { ChapterView } from '../components/ChapterView';
import { Confetti } from '../components/Confetti';
import { DifficultyBadge } from '../components/DifficultyBadge';
import { Disclaimer } from '../components/Disclaimer';
import { SourceList } from '../components/SourceList';
import { useAuth } from '../hooks/useAuth';
import { useLearner } from '../hooks/useLearner';
import { LessonRepository } from '../repositories/LessonRepository';
import { badgeService } from '../services/badgeService';
import { isLessonComplete, progressService } from '../services/progressService';
import { scenariosForCategory } from '../services/scenarioService';
import { formatDate } from '../utils/format';
import { NotFoundPage } from './NotFoundPage';

export function LessonPage() {
  const { categorySlug = '', lessonSlug = '' } = useParams();
  const category = LessonRepository.getCategoryBySlug(categorySlug);
  const lesson = LessonRepository.getLessonBySlug(lessonSlug);
  if (!category || !lesson || lesson.categoryId !== category.id) return <NotFoundPage />;
  return <LessonView key={lesson.id} lesson={lesson} categorySlug={category.slug} categoryTitle={category.title} categoryId={category.id} />;
}

interface LessonViewProps {
  lesson: Lesson;
  categoryId: string;
  categorySlug: string;
  categoryTitle: string;
}

/** Cât loc lasă sus bara fixă a site-ului la derularea spre un capitol (ca scroll-mt-24). */
const HEADER_OFFSET_PX = 96;

function LessonView({ lesson, categoryId, categorySlug, categoryTitle }: LessonViewProps) {
  const { user } = useAuth();
  const { learnerId } = useLearner();
  const [current, setCurrent] = useState(0);
  const [saved] = useState(() => progressService.get(learnerId, lesson.id));
  // Blocurile terminate: cele salvate (în cont sau, fără cont, în browser) + cele terminate în această vizită.
  const [doneBlocks, setDoneBlocks] = useState<Set<string>>(() => new Set(saved?.doneBlocks ?? []));
  const [completed, setCompleted] = useState(() => saved?.completed ?? false);
  const [celebrate, setCelebrate] = useState(0);

  const required = interactiveBlockIds(lesson);
  const doneCount = required.filter((id) => doneBlocks.has(id)).length;
  const hasScenarios = scenariosForCategory(categoryId).length > 0;
  const chapter = lesson.chapters[current];
  const total = lesson.chapters.length;
  const practiceTo = `/categorii/${categorySlug}/exerseaza`;

  const doneChapters = new Set(
    lesson.chapters.flatMap((_, index) => {
      const ids = interactiveBlockIds(lesson, index);
      return ids.length > 0 && ids.every((id) => doneBlocks.has(id)) ? [index] : [];
    }),
  );

  function handleBlockDone(blockId: string, score?: number) {
    const next = new Set(doneBlocks).add(blockId);
    setDoneBlocks(next);
    progressService.recordBlock(learnerId, lesson, blockId, score);
    if (!completed && isLessonComplete(lesson, next)) {
      setCompleted(true);
      setCelebrate((n) => n + 1);
      badgeService.check(learnerId);
    }
  }

  // La schimbarea capitolului, pagina sare la începutul noului capitol — după ce acesta e afișat (altfel, pe telefon,
  // derularea pornea de la lungimea capitolului vechi și se vedea întâi finalul paginii). Fără animație: sare direct.
  const chapterTop = useRef<HTMLDivElement>(null);
  const changedChapter = useRef(false);
  useLayoutEffect(() => {
    if (!changedChapter.current) return;
    const target = chapterTop.current;
    if (target) window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY - HEADER_OFFSET_PX, behavior: 'instant' });
  }, [current]);

  function goTo(index: number) {
    changedChapter.current = true;
    setCurrent(index);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      {celebrate > 0 && <Confetti key={celebrate} />}
      <Breadcrumbs
        items={[
          { label: 'Acasă', to: '/' },
          { label: 'Categorii', to: '/categorii' },
          { label: categoryTitle, to: `/categorii/${categorySlug}` },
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
        {required.length > 0 && (
          <div className="mt-4 max-w-md" data-testid="lesson-progress">
            <div className="flex justify-between text-sm font-semibold text-navy-800">
              <span>Activități terminate</span>
              <span className="tabular-nums">{doneCount} din {required.length}</span>
            </div>
            <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-navy-100" aria-hidden="true">
              <div
                className="h-full rounded-full bg-emerald-500 motion-safe:transition-[width] motion-safe:duration-500"
                style={{ width: `${(doneCount / required.length) * 100}%` }}
              />
            </div>
          </div>
        )}
      </header>

      <div className="mt-8 grid gap-8 lg:grid-cols-[260px_1fr]">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <ChapterStepper chapters={lesson.chapters} current={current} onSelect={goTo} done={doneChapters} />
        </aside>

        <div id="capitol-curent" ref={chapterTop} className="min-w-0 scroll-mt-24 space-y-10">
          {chapter && (
            <ChapterView key={current} chapter={chapter} index={current} total={total} doneBlocks={doneBlocks} onBlockDone={handleBlockDone} />
          )}

          {completed && (
            <div className="flex flex-col gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 sm:flex-row sm:items-center sm:justify-between motion-safe:animate-pop" role="status">
              <p className="font-semibold text-emerald-900">
                <span aria-hidden="true">🎉 </span>Ai terminat lecția!{' '}
                {user ? 'Progresul tău a fost salvat.' : (
                  <>
                    Progresul e salvat temporar, în acest browser. <Link to="/inregistrare" className="underline">Creează cont</Link> ca să-l păstrezi.
                  </>
                )}
              </p>
              {hasScenarios && (
                <Link to={practiceTo} className="rounded-xl bg-accent-700 px-4 py-2 text-center text-sm font-semibold text-white hover:bg-accent-600">
                  Exersează scenariile →
                </Link>
              )}
            </div>
          )}
          {!completed && current === total - 1 && hasScenarios && (
            <p className="text-sm text-navy-700">
              Gata cu teoria?{' '}
              <Link to={practiceTo} className="font-semibold text-accent-700 hover:underline">Exersează scenariile din categorie →</Link>
            </p>
          )}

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
