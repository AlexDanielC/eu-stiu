import type { AuthError, User as AuthUser } from '@supabase/supabase-js';
import type { PublicUser } from '../types';
import { supabase } from '../lib/supabase';
import { ProfileRepository } from '../repositories/ProfileRepository';
import { PlanRepository } from '../repositories/PlanRepository';
import { clearUserData, loadUserData } from '../repositories/userData';
import { moveGuestProgressToAccount } from './guestProgress';
import { normalizeEmail } from '../utils/validation';

/**
 * Conturi reale, prin Supabase Auth (decizia 24): parola nu ajunge niciodată în browser sau în cod,
 * o verifică serverul Supabase. Adminul = rolul din tabelul profiles (setat manual, vezi supabase/schema.sql).
 */

export type AuthResult = { ok: true; authUser: AuthUser } | { ok: false; error: string };

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

/** Mesajele Supabase, traduse pentru utilizator. */
function messageFor(error: AuthError): string {
  switch (error.code) {
    case 'user_already_exists':
    case 'email_exists':
      return 'Există deja un cont cu această adresă de email. Autentifică-te.';
    case 'invalid_credentials':
      return 'Email sau parolă greșită.';
    case 'weak_password':
      return 'Parola e prea slabă. Alege una mai lungă.';
    case 'email_address_invalid':
      return 'Adresa de email nu pare validă.';
    case 'over_request_rate_limit':
    case 'over_email_send_rate_limit':
      return 'Prea multe încercări într-un timp scurt. Mai încearcă peste câteva minute.';
    case 'email_not_confirmed':
      return 'Contul nu a fost confirmat pe email.';
    default:
      return error.status === 0 || error.name === 'AuthRetryableFetchError'
        ? 'Nu ne-am putut conecta la server. Verifică internetul și mai încearcă.'
        : 'A apărut o eroare. Mai încearcă o dată.';
  }
}

export const authService = {
  async register(input: RegisterInput): Promise<AuthResult> {
    const { data, error } = await supabase.auth.signUp({
      email: normalizeEmail(input.email),
      password: input.password,
      options: { data: { name: input.name.trim() } },
    });
    if (error) return { ok: false, error: messageFor(error) };
    // Fără sesiune = confirmarea pe email e încă pornită în Supabase (trebuie oprită, decizia 24).
    if (!data.user || !data.session) {
      return { ok: false, error: 'Contul a fost creat, dar trebuie confirmat pe email. Contactează administratorul.' };
    }
    return { ok: true, authUser: data.user };
  },

  async login(emailInput: string, password: string): Promise<AuthResult> {
    const { data, error } = await supabase.auth.signInWithPassword({ email: normalizeEmail(emailInput), password });
    if (error) return { ok: false, error: messageFor(error) };
    return { ok: true, authUser: data.user };
  },

  /**
   * Autentificare cu Google: browserul pleacă la Google și se întoarce pe `returnPath` (ex. „/cont”).
   * Contul se creează automat la prima autentificare (numele vine de la Google).
   */
  async loginWithGoogle(returnPath: string): Promise<{ ok: false; error: string } | { ok: true }> {
    const redirectTo = new URL(import.meta.env.BASE_URL + returnPath.replace(/^\//, ''), window.location.origin).href;
    const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo } });
    if (error) return { ok: false, error: messageFor(error) };
    return { ok: true };
  },

  async logout(): Promise<void> {
    PlanRepository.flush(); // o modificare a planului încă netrimisă pleacă înainte de ieșire
    clearUserData();
    // „local”: sesiunea se șterge din browser imediat, înaintea cererii la server; celelalte dispozitive rămân conectate.
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error) console.error('Ieșirea din cont a eșuat pe server:', error);
  },

  /** Șterge definitiv contul și toate datele lui (decizia 27). */
  async deleteAccount(): Promise<{ ok: boolean; error?: string }> {
    const { error } = await supabase.rpc('delete_own_account');
    if (error) {
      console.error('Ștergerea contului a eșuat:', error);
      return { ok: false, error: 'Contul nu a putut fi șters. Verifică internetul și mai încearcă.' };
    }
    clearUserData();
    await supabase.auth.signOut({ scope: 'local' });
    return { ok: true };
  },

  /** Contul din sesiunea salvată în browser, dacă există (fără cerere la server). */
  async currentAuthUser(): Promise<AuthUser | null> {
    const { data } = await supabase.auth.getSession();
    return data.session?.user ?? null;
  },

  /** Pregătește contul pentru interfață: profilul + datele lui. Nu aruncă erori. */
  async hydrate(authUser: AuthUser): Promise<PublicUser> {
    const [profile] = await Promise.all([ProfileRepository.get(authUser.id), loadUserData(authUser.id)]);
    // Progresul făcut fără cont (varianta de test) se mută în cont; mutarea în memorie e imediată,
    // confirmarea serverului (și ștergerea copiei din browser) vine în fundal.
    void moveGuestProgressToAccount(authUser.id);
    const metadata = authUser.user_metadata as { name?: string; full_name?: string };
    return {
      id: authUser.id,
      name: profile?.name || metadata.name || metadata.full_name || 'prietene',
      email: authUser.email ?? '',
      role: profile?.role ?? 'user',
      createdAt: profile?.createdAt ?? authUser.created_at,
    };
  },

  onSessionChange(callback: (authUser: AuthUser | null) => void): () => void {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      // Recomandarea Supabase: fără alte cereri direct în acest callback → le amânăm.
      setTimeout(() => callback(session?.user ?? null), 0);
    });
    return () => data.subscription.unsubscribe();
  },
};
