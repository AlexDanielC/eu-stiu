import { Link } from 'react-router';
import { DISCLAIMER_TEXT } from './Disclaimer';
import { Logo } from './Logo';

export function Footer() {
  return (
    <footer className="mt-16 bg-navy-950 text-navy-100">
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-10 md:grid-cols-2">
        <div>
          <Logo variant="dark" size="sm" />
          <p className="mt-2 text-sm leading-relaxed">{DISCLAIMER_TEXT}</p>
        </div>
        <div className="text-sm leading-relaxed md:text-right">
          <p>
            Pentru dezastre majore și informații oficiale, consultă platforma{' '}
            <a
              href="https://fiipregatit.ro/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-accent-400 underline underline-offset-2 hover:text-accent-100"
            >
              fiipregatit.ro
            </a>{' '}
            a Departamentului pentru Situații de Urgență.
          </p>
          <p className="mt-3 text-navy-300">
            © {new Date().getFullYear()} Eu Știu! · Proiect educațional UVT ·{' '}
            <Link to="/confidentialitate" className="underline underline-offset-2 hover:text-accent-100">Confidențialitate</Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
