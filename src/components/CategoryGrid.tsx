import { LessonRepository } from '../repositories/LessonRepository';
import { CategoryCard } from './CategoryCard';

export function CategoryGrid({ headingLevel = 3 }: { headingLevel?: 2 | 3 }) {
  const categories = LessonRepository.getCategories();

  return (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {categories.map((category) => (
        <li key={category.id}>
          <CategoryCard category={category} lessonCount={LessonRepository.countLessonsByCategory(category.id)} headingLevel={headingLevel} />
        </li>
      ))}
    </ul>
  );
}
