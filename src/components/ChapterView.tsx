import type { Chapter } from '../types';
import { MarkdownContent } from './MarkdownContent';
import { KeyPoints } from './KeyPoints';
import { ChapterQuiz } from './ChapterQuiz';

interface ChapterViewProps {
  chapter: Chapter;
  index: number;
  total: number;
  onQuizSubmit?: (score: number) => void;
}

export function ChapterView({ chapter, index, total, onQuizSubmit }: ChapterViewProps) {
  return (
    <article className="space-y-6" aria-labelledby={`capitol-${index}`}>
      <header>
        <p className="text-sm font-semibold uppercase tracking-wide text-accent-700">
          Capitolul {index + 1} din {total}
        </p>
        <h2 id={`capitol-${index}`} className="mt-1 text-2xl font-bold text-navy-900">{chapter.title}</h2>
      </header>

      {chapter.image && (
        <img src={chapter.image} alt={chapter.imageAlt ?? ''} className="w-full rounded-2xl object-cover" />
      )}

      <MarkdownContent text={chapter.body} />
      <KeyPoints points={chapter.keyPoints} />
      <ChapterQuiz key={index} quiz={chapter.quiz} quizId={`quiz-${index}`} onSubmit={onQuizSubmit} />
    </article>
  );
}
