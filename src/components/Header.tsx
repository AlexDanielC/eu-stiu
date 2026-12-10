import { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router';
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
  const base = 'block whitespace-nowrap rounded-lg px-3 py-2 font-medium transition-colors';
  return isActive
    ? `${base} bg-navy-700 text-white`
    : `${base} text-navy-100 hover:bg-navy-800 hover:text-white`;
}

// Butoanele de cont ies în evidență, dar discret (cerințele autorului, 10.12.2026): contur fin, semi-transparent, cu un
// fundal ușor „de sticlă”; culoarea doar ca accent (iconița). „Creează cont” rămâne singurul buton plin.
const accountBase = 'flex items-center justify-center gap-2 rounded-xl border px-4 py-2 text-center text-[0.95rem] font-semibold whitespace-nowrap transition-all duration-200';
const ctaClass = `${accountBase} border-accent-400/60 bg-gradient-to-b from-accent-400 to-accent-500 text-navy-950 shadow-md shadow-accent-500/20 hover:from-accent-400 hover:to-accent-400 hover:shadow-accent-500/30`;
function outlineClass({ isActive }: { isActive: boolean }): string {
  return `${accountBase} ${isActive
    ? 'border-accent-400/60 bg-white/10 text-white'
    : 'border-white/15 bg-white/[0.04] text-navy-50 hover:border-accent-400/50 hover:bg-white/10 hover:text-white'} [&>svg]:text-accent-400`;
}
const logoutClass = `${accountBase} w-full border-rose-300/25 bg-white/[0.04] text-rose-100 hover:border-rose-300/50 hover:bg-rose-500/15 hover:text-white [&>svg]:text-rose-300`;

/** Primul buton de cont: pe telefon, despărțit de restul meniului printr-o linie; pe ecran lat, puțin mai la dreapta. */
const SEPARATOR = 'mt-1 border-t border-navy-800 pt-3 xl:mt-0 xl:ml-2 xl:border-0 xl:pt-0';

function PersonIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />
    </svg>
  );
}

function ExitIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h3" /><path d="M16 17l5-5-5-5" /><path d="M21 12H9" />
    </svg>
  );
}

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
              <span className="xl:sr-only">Caută</span>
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
          <>
            <li className={SEPARATOR}>
              <NavLink to="/cont" className={outlineClass}><PersonIcon />Contul meu</NavLink>
            </li>
            <li>
              <button type="button" onClick={handleLogout} className={logoutClass}>
                <ExitIcon />Deconectează-te
              </button>
            </li>
          </>
        ) : (
          <>
            <li className={SEPARATOR}>
              <NavLink to="/autentificare" className={outlineClass}>Autentificare</NavLink>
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

        <nav className="hidden xl:block" aria-label="Meniu principal">
          {renderItems('flex items-center gap-1')}
        </nav>

        <button
          type="button"
          className="rounded-lg p-2 text-white hover:bg-navy-800 xl:hidden"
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
        <nav id="mobile-menu" className="border-t border-navy-800 xl:hidden" aria-label="Meniu principal">
          {renderItems('mx-auto max-w-6xl space-y-2 px-4 py-3')}
        </nav>
      )}
    </header>
  );
}
