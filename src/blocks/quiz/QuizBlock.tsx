import { INTERACTIVE_TYPES } from '../interactive';
import type { QuizBlock as QuizBlockData } from '../../types';
import { ChapterQuiz } from '../../components/ChapterQuiz';
import type { BlockDefinition, BlockProps } from '../types';
import { requireText } from '../types';

function QuizBlockView({ block, onDone }: BlockProps<QuizBlockData>) {
  return <ChapterQuiz quiz={block.questions} quizId={block.id} onSubmit={(score) => onDone(score)} />;
}

export const quizBlock: BlockDefinition<QuizBlockData> = {
  type: 'quiz',
  label: 'Quiz',
  icon: '🧠',
  description: 'Întrebări cu variante de răspuns și explicații.',
  interactive: INTERACTIVE_TYPES.quiz,
  fields: [
    {
      key: 'questions', label: 'Întrebări', type: 'list', required: true, min: 1, itemLabel: 'o întrebare',
      itemFields: [
        { key: 'question', label: 'Întrebarea', type: 'text', required: true },
        { key: 'options', label: 'Variante', type: 'stringList', required: true, min: 2, max: 4 },
        { key: 'correctIndex', label: 'Varianta corectă', type: 'optionIndex', optionsFrom: 'options', required: true },
        { key: 'explanation', label: 'Explicația', type: 'textarea', required: true },
      ],
    },
  ],
  empty: () => ({ type: 'quiz', questions: [{ question: '', options: ['', ''], correctIndex: 0, explanation: '' }] }),
  validate: (block) => {
    if (block.questions.length === 0) return ['Adaugă cel puțin o întrebare.'];
    return block.questions.flatMap((q, i) => [
      ...requireText(q.question, `Întrebarea ${i + 1}`),
      ...(q.options.length >= 2 && q.options.length <= 4 ? [] : [`Întrebarea ${i + 1} trebuie să aibă 2–4 variante.`]),
      ...(q.correctIndex >= 0 && q.correctIndex < q.options.length ? [] : [`Întrebarea ${i + 1}: varianta corectă nu există.`]),
      ...(q.options.every((option) => option.trim()) ? [] : [`Întrebarea ${i + 1}: completează toate variantele.`]),
      ...(new Set(q.options.map((option) => option.trim())).size === q.options.length ? [] : [`Întrebarea ${i + 1}: două variante au același text.`]),
      ...requireText(q.explanation, `Explicația întrebării ${i + 1}`),
    ]);
  },
  Component: QuizBlockView,
};
