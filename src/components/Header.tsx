import { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useLogout } from '../hooks/useLogout';
import { usePlan } from '../hooks/usePlan';
import { expiryAlerts } from '../services/planService';
import { Logo } from './Logo';

interface NavItem {
  to: string;
  label: string;
  end?: boolean;
  /** Punct roșu: produse expirate / care expiră curând în rucsac. */
  alert?: string;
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
  const { plan } = usePlan();
  const alerts = expiryAlerts(plan);
  const alertCount = alerts.expired.length + alerts.soon.length;

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  const items: NavItem[] = [
    { to: '/', label: 'Acasă', end: true },
    { to: '/categorii', label: 'Categorii' },
    { to: '/progres', label: 'Progresul meu' },
    { to: '/plan', label: 'Planul meu', alert: alertCount ? `${alertCount} ${alertCount === 1 ? 'produs expiră' : 'produse expiră'} sau au expirat` : undefined },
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
        <li>
          <NavLink to="/cautare" className={navClass} aria-label="Caută în lecții și scenarii" title="Caută">
            <span className="flex items-center gap-2">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                <circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" />
              </svg>
              <span className="lg:sr-only">Caută</span>
            </span>
          </NavLink>
        </li>
        {items.map((item) => (
          <li key={item.to}>
            <NavLink to={item.to} end={item.end} className={navClass}>
              <span className="relative">
                {item.label}
                {item.alert && (
                  <>
                    <span aria-hidden="true" className="absolute -right-2.5 -top-1 h-2.5 w-2.5 rounded-full bg-rose-500 ring-2 ring-navy-900 motion-safe:animate-urgent" />
                    <span className="sr-only"> ({item.alert})</span>
                  </>
                )}
              </span>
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

        <nav className="hidden lg:block" aria-label="Meniu principal">
          {renderItems('flex items-center gap-1')}
        </nav>

        <button
          type="button"
          className="rounded-lg p-2 text-white hover:bg-navy-800 lg:hidden"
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
        <nav id="mobile-menu" className="border-t border-navy-800 lg:hidden" aria-label="Meniu principal">
          {renderItems('mx-auto max-w-6xl space-y-1 px-4 py-3')}
        </nav>
      )}
    </header>
  );
}
