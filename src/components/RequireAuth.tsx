import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

/**
 * Pagină accesibilă doar cu cont. Fără cont → autentificare, apoi înapoi aici.
 * Parametrii din adresă se păstrează: dacă întoarcerea de la Google a eșuat (?error=…),
 * pagina de autentificare poate afișa motivul.
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const location = useLocation();
  if (!user) {
    return <Navigate to={{ pathname: '/autentificare', search: location.search }} replace state={{ from: location.pathname }} />;
  }
  return <>{children}</>;
}

/** Pagină accesibilă doar adminilor. */
export function RequireAdmin({ children }: { children: ReactNode }) {
  const { user, isAdmin } = useAuth();
  const location = useLocation();
  if (!user) return <Navigate to="/autentificare" replace state={{ from: location.pathname }} />;
  if (!isAdmin) return <Navigate to="/cont" replace />;
  return <>{children}</>;
}
