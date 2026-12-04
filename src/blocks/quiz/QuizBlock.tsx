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
      key: 'questions', label: 'Întrebări', type: 'list', required: true, min: 1,
      itemFields: [
        { key: 'question', label: 'Întrebarea', type: 'text', required: true },
        { key: 'options', label: 'Variante', type: 'stringList', required: true, min: 2, max: 4 },
        { key: 'correctIndex', label: 'Varianta corectă (numărul ei, de la 0)', type: 'number', required: true },
        { key: 'explanation', label: 'Explicația', type: 'textarea', required: true },
      ],
    },
  ],
  validate: (block) => {
    if (block.questions.length === 0) return ['Adaugă cel puțin o întrebare.'];
    return block.questions.flatMap((q, i) => [
      ...requireText(q.question, `Întrebarea ${i + 1}`),
      ...(q.options.length >= 2 && q.options.length <= 4 ? [] : [`Întrebarea ${i + 1} trebuie să aibă 2–4 variante.`]),
      ...(q.correctIndex >= 0 && q.correctIndex < q.options.length ? [] : [`Întrebarea ${i + 1}: varianta corectă nu există.`]),
    ]);
  },
  Component: QuizBlockView,
};
