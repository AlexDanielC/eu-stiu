/**
 * Legătura cu baza de date (Supabase, decizia 23).
 * Ambele valori sunt PUBLICE prin natura lor: ajung oricum în browserul fiecărui vizitator.
 * Datele sunt protejate de regulile de acces din bază (RLS, vezi supabase/schema.sql).
 * Cheia secretă (service_role / sb_secret_…) NU are ce căuta în proiect.
 */
export const SUPABASE_URL = 'https://vasyzjgdmhljmsfxcjgr.supabase.co';
export const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_gd-kFSD2i3N9OGQ4wIetqg_tQU3TvTt';
