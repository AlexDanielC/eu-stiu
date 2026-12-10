import { Link } from 'react-router';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { CategoryGrid } from '../components/CategoryGrid';
import { NotExpertsCard } from '../components/PrepNote';

export function CategoriesPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <Breadcrumbs items={[{ label: 'Acasă', to: '/' }, { label: 'Categorii' }]} />
      <h1 className="mt-4 text-3xl font-bold text-navy-900 md:text-4xl">Categorii</h1>
      <p className="mt-2 max-w-2xl text-navy-700">
        Fiecare categorie are lecții scurte care te pregătesc și scenarii în care exersezi ce ai învățat.
      </p>

      <Link
        to="/exerseaza"
        className="group mt-6 flex flex-col gap-4 rounded-3xl bg-navy-900 p-5 text-white shadow-md transition hover:bg-navy-800 sm:flex-row sm:items-center sm:justify-between md:p-6"
      >
        <span className="flex items-center gap-4">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-navy-800 text-3xl motion-safe:transition-transform motion-safe:group-hover:rotate-12" aria-hidden="true">🎲</span>
          <span>
            <span className="block text-xl font-bold">Scenarii aleatorii</span>
            <span className="mt-0.5 block text-sm text-navy-100">O rundă de 5 scenarii amestecate, din toate categoriile.</span>
          </span>
        </span>
        <span className="rounded-xl bg-accent-500 px-5 py-2.5 text-center font-semibold text-navy-950 group-hover:bg-accent-400">
          Începe →
        </span>
      </Link>
      <div className="mt-8">
        <CategoryGrid headingLevel={2} />
      </div>
      <NotExpertsCard />
    </div>
  );
}
