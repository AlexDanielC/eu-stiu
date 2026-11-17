import { LessonRepository } from '../repositories/LessonRepository';
import { CategoryCard } from './CategoryCard';

export function CategoryGrid() {
  const categories = LessonRepository.getCategories();

  return (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {categories.map((category) => (
        <li key={category.id}>
          <CategoryCard category={category} lessonCount={LessonRepository.countLessonsByCategory(category.id)} />
        </li>
      ))}
    </ul>
  );
}
