import { Breadcrumbs } from '../components/Breadcrumbs';
import { CategoryGrid } from '../components/CategoryGrid';

export function CategoriesPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <Breadcrumbs items={[{ label: 'Acasă', to: '/' }, { label: 'Categorii' }]} />
      <h1 className="mt-4 text-3xl font-bold text-navy-900 md:text-4xl">Categorii</h1>
      <p className="mt-2 max-w-2xl text-navy-700">
        Fiecare categorie conține lecții scurte, cu idei-cheie, quiz-uri și surse oficiale.
      </p>
      <div className="mt-8">
        <CategoryGrid headingLevel={2} />
      </div>
    </div>
  );
}
