import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <p className="text-6xl font-extrabold text-accent-500">404</p>
      <h1 className="mt-4 text-2xl font-bold text-navy-900">Pagina nu a fost găsită</h1>
      <p className="mt-2 text-navy-700">Este posibil ca adresa să fie greșită sau pagina să fi fost mutată.</p>
      <Link to="/" className="mt-6 inline-block rounded-xl bg-navy-900 px-5 py-2.5 font-semibold text-white hover:bg-navy-700">
        Înapoi la pagina principală
      </Link>
    </div>
  );
}
