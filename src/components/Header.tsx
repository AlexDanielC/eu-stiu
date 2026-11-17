import { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useLogout } from '../hooks/useLogout';
import { Logo } from './Logo';

interface NavItem {
  to: string;
  label: string;
  end?: boolean;
}

function navClass({ isActive }: { isActive: boolean }): string {
  const base = 'block rounded-lg px-3 py-2 font-medium transition-colors';
  return isActive
    ? `${base} bg-navy-700 text-white`
    : `${base} text-navy-100 hover:bg-navy-800 hover:text-white`;
}

const ctaClass = 'block rounded-lg bg-accent-500 px-4 py-2 text-center font-semibold text-navy-950 hover:bg-accent-400';
const logoutClass = 'block w-full rounded-lg px-3 py-2 text-left font-medium text-navy-100 hover:bg-navy-800 hover:text-white';

export function Header() {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const { user, isAdmin } = useAuth();
  const logout = useLogout();

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  const items: NavItem[] = [
    { to: '/', label: 'Acasă', end: true },
    { to: '/categorii', label: 'Categorii' },
    ...(user ? [{ to: '/cont', label: 'Contul meu' }] : []),
    ...(isAdmin ? [{ to: '/admin', label: 'Admin' }] : []),
  ];

  function handleLogout() {
    setOpen(false);
    logout();
  }

  function renderItems(listClass: string) {
    return (
      <ul className={listClass}>
        {items.map((item) => (
          <li key={item.to}>
            <NavLink to={item.to} end={item.end} className={navClass}>
              {item.label}
            </NavLink>
          </li>
        ))}
        {user ? (
          <li>
            <button type="button" onClick={handleLogout} className={logoutClass}>
              Ieși
            </button>
          </li>
        ) : (
          <>
            <li>
              <NavLink to="/autentificare" className={navClass}>Autentificare</NavLink>
            </li>
            <li>
              <NavLink to="/inregistrare" className={ctaClass}>Creează cont</NavLink>
            </li>
          </>
        )}
      </ul>
    );
  }

  return (
    <header className="sticky top-0 z-30 bg-navy-900 shadow-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Logo />

        <nav className="hidden md:block" aria-label="Meniu principal">
          {renderItems('flex items-center gap-1')}
        </nav>

        <button
          type="button"
          className="rounded-lg p-2 text-white hover:bg-navy-800 md:hidden"
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? 'Închide meniul' : 'Deschide meniul'}
          onClick={() => setOpen((value) => !value)}
        >
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>
      </div>

      {open && (
        <nav id="mobile-menu" className="border-t border-navy-800 md:hidden" aria-label="Meniu principal">
          {renderItems('mx-auto max-w-6xl space-y-1 px-4 py-3')}
        </nav>
      )}
    </header>
  );
}
