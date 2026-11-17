import { startTransition, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from './useAuth';

/**
 * Ieșire din cont + întoarcere pe pagina principală.
 * Ambele actualizări rulează în aceeași tranziție; altfel o pagină protejată
 * (ex. /cont) ar observa întâi lipsa utilizatorului și ar redirecționa la autentificare.
 */
export function useLogout(): () => void {
  const { logout } = useAuth();
  const navigate = useNavigate();

  return useCallback(() => {
    startTransition(() => {
      navigate('/', { replace: true });
      logout();
    });
  }, [logout, navigate]);
}
