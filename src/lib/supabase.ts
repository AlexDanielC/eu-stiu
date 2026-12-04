import { createClient } from '@supabase/supabase-js';
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from '../config';

/**
 * Clientul Supabase, folosit doar din repositories și authService. Sesiunea se păstrează în browser.
 * PKCE: la întoarcerea de la Google, adresa conține doar un cod de unică folosință (nu sesiunea),
 * schimbat pe sesiune doar de browserul care a pornit autentificarea.
 */
export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce' },
});
