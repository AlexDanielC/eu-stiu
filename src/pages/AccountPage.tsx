import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useLogout } from '../hooks/useLogout';
import { formatDate } from '../utils/format';

const upcoming = [
  { icon: '📊', title: 'Scor de pregătire', text: 'Cât de pregătit ești, pe fiecare categorie.' },
  { icon: '🏅', title: 'Insigne', text: 'Le câștigi exersând scenarii și terminând lecții.' },
  { icon: '🎒', title: 'Plan de urgență', text: 'Contacte, puncte de întâlnire și trusa ta de urgență.' },
];

export function AccountPage() {
  const { user, isAdmin } = useAuth();
  const handleLogout = useLogout();
  if (!user) return null;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <header className="flex flex-col gap-4 rounded-3xl bg-navy-900 p-6 text-white sm:flex-row sm:items-center sm:justify-between md:p-8">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-accent-400">Contul meu</p>
          <h1 className="mt-1 text-3xl font-bold">Salut, {user.name}!</h1>
          <p className="mt-1 text-navy-100">
            {user.email} · cont creat la {formatDate(user.createdAt)}
            {isAdmin && <span className="ml-2 rounded-full bg-accent-500 px-2 py-0.5 text-xs font-bold text-navy-950">Admin</span>}
          </p>
        </div>
        <button type="button" onClick={handleLogout}
          className="self-start rounded-xl border border-navy-500 px-5 py-2.5 font-semibold text-white hover:bg-navy-800 sm:self-center">
          Ieși din cont
        </button>
      </header>

      <h2 className="mt-10 text-xl font-bold text-navy-900">În curând aici</h2>
      <ul className="mt-4 grid gap-4 sm:grid-cols-3">
        {upcoming.map((item) => (
          <li key={item.title} className="rounded-2xl border border-dashed border-navy-200 bg-white p-5">
            <span className="text-2xl" aria-hidden="true">{item.icon}</span>
            <h3 className="mt-2 font-bold text-navy-900">{item.title}</h3>
            <p className="mt-1 text-sm text-navy-700">{item.text}</p>
          </li>
        ))}
      </ul>

      <Link to="/categorii" className="mt-8 inline-block rounded-xl bg-accent-700 px-5 py-3 font-semibold text-white hover:bg-accent-600">
        Începe să exersezi
      </Link>
    </div>
  );
}
