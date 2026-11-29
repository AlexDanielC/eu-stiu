import { useAuth } from '../hooks/useAuth';
import { LessonRepository } from '../repositories/LessonRepository';
import { ScenarioRepository } from '../repositories/ScenarioRepository';
import { progressService } from '../services/progressService';
import { CategoryCard } from './CategoryCard';

export function CategoryGrid({ headingLevel = 3 }: { headingLevel?: 2 | 3 }) {
  const { user } = useAuth();
  const categories = LessonRepository.getCategories();
  const completed = user ? progressService.completedLessonIds(user.id) : null;

  return (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {categories.map((category) => {
        const lessons = LessonRepository.getLessonsByCategory(category.id);
        return (
          <li key={category.id}>
            <CategoryCard
              category={category}
              lessonCount={lessons.length}
              scenarioCount={ScenarioRepository.countByCategory(category.id)}
              completedLessons={completed ? lessons.filter((lesson) => completed.has(lesson.id)).length : null}
              headingLevel={headingLevel}
            />
          </li>
        );
      })}
    </ul>
  );
}
