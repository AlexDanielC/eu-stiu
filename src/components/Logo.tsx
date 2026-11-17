import { Link } from 'react-router-dom';

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2 rounded-lg" aria-label="Eu Știu! — pagina principală">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-500" aria-hidden="true">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      </span>
      <span className="text-xl font-extrabold tracking-tight text-white">
        Eu <span className="text-accent-400">Știu!</span>
      </span>
    </Link>
  );
}
