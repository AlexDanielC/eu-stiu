import { createContext, useCallback, useMemo, useState, type ReactNode } from 'react';
import type { PublicUser } from '../types';
import { authService, type AuthResult, type RegisterInput } from '../services/authService';

export interface AuthContextValue {
  user: PublicUser | null;
  isAdmin: boolean;
  register: (input: RegisterInput) => Promise<AuthResult>;
  login: (email: string, password: string) => Promise<AuthResult>;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(() => authService.getCurrentUser());

  const register = useCallback(async (input: RegisterInput) => {
    const result = await authService.register(input);
    if (result.ok) setUser(result.user);
    return result;
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const result = await authService.login(email, password);
    if (result.ok) setUser(result.user);
    return result;
  }, []);

  const logout = useCallback(() => {
    authService.logout();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, isAdmin: user?.role === 'admin', register, login, logout }),
    [user, register, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
