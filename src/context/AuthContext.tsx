import { createContext, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { User as AuthUser } from '@supabase/supabase-js';
import type { PublicUser } from '../types';
import { authService, type RegisterInput } from '../services/authService';

export type ActionResult = { ok: true } | { ok: false; error: string };

export interface AuthContextValue {
  user: PublicUser | null;
  isAdmin: boolean;
  /** false cât timp se verifică sesiunea salvată și se încarcă datele contului. */
  ready: boolean;
  register: (input: RegisterInput) => Promise<ActionResult>;
  login: (email: string, password: string) => Promise<ActionResult>;
  logout: () => void;
  deleteAccount: () => Promise<ActionResult>;
  /** Linkul „Am uitat parola” din email: intră în cont cu codul din link. */
  openRecoveryLink: (tokenHash: string) => Promise<ActionResult>;
  openDeletionLink: (tokenHash: string) => Promise<ActionResult>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [ready, setReady] = useState(false);
  // Contul pentru care se încarcă / s-au încărcat datele; aceeași încărcare e refolosită
  // (la autentificare, atât formularul, cât și evenimentul Supabase cer același cont).
  const loading = useRef<{ id: string; promise: Promise<void> } | null>(null);

  const applyAuthUser = useCallback((authUser: AuthUser | null): Promise<void> => {
    if (!authUser) {
      loading.current = null;
      setUser(null);
      return Promise.resolve();
    }
    if (loading.current?.id === authUser.id) return loading.current.promise;
    const promise = authService.hydrate(authUser).then((publicUser) => {
      if (loading.current?.id === authUser.id) setUser(publicUser);
    });
    loading.current = { id: authUser.id, promise };
    return promise;
  }, []);

  useEffect(() => {
    let active = true;
    authService.currentAuthUser()
      .then((authUser) => applyAuthUser(authUser))
      .finally(() => { if (active) setReady(true); });
    // Ieșire / intrare în alt tab, întoarcerea de la Google, sesiune expirată.
    const unsubscribe = authService.onSessionChange((authUser) => { void applyAuthUser(authUser); });
    return () => { active = false; unsubscribe(); };
  }, [applyAuthUser]);

  const register = useCallback(async (input: RegisterInput): Promise<ActionResult> => {
    const result = await authService.register(input);
    if (!result.ok) return result;
    await applyAuthUser(result.authUser);
    return { ok: true };
  }, [applyAuthUser]);

  const login = useCallback(async (email: string, password: string): Promise<ActionResult> => {
    const result = await authService.login(email, password);
    if (!result.ok) return result;
    await applyAuthUser(result.authUser);
    return { ok: true };
  }, [applyAuthUser]);

  const logout = useCallback(() => {
    loading.current = null;
    setUser(null);
    void authService.logout();
  }, []);

  const deleteAccount = useCallback(async (): Promise<ActionResult> => {
    const result = await authService.deleteAccount();
    // Utilizatorul se scoate din interfață de către pagină, cu logout() (odată cu navigarea).
    if (!result.ok) return { ok: false, error: result.error ?? 'Contul nu a putut fi șters.' };
    return { ok: true };
  }, []);

  const openRecoveryLink = useCallback(async (tokenHash: string): Promise<ActionResult> => {
    const result = await authService.verifyRecoveryLink(tokenHash);
    if (!result.ok) return result;
    await applyAuthUser(result.authUser);
    return { ok: true };
  }, [applyAuthUser]);

  const openDeletionLink = useCallback(async (tokenHash: string): Promise<ActionResult> => {
    const result = await authService.verifyDeletionLink(tokenHash);
    if (!result.ok) return result;
    await applyAuthUser(result.authUser);
    return { ok: true };
  }, [applyAuthUser]);

  const value = useMemo(
    () => ({ user, isAdmin: user?.role === 'admin', ready, register, login, logout, deleteAccount, openRecoveryLink, openDeletionLink }),
    [user, ready, register, login, logout, deleteAccount, openRecoveryLink, openDeletionLink],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
