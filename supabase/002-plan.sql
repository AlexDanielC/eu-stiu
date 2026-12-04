-- ============================================================================
-- Eu Știu! — Planul de urgență (etapa 5b)
-- Se rulează O SINGURĂ DATĂ în Supabase → SQL Editor → New query → Run
-- (după supabase/schema.sql).
--
-- Un rând pe cont, cu tot planul într-un câmp JSON (contacte, puncte de întâlnire,
-- trusă, „Casa mea”, notă). Datele din plan sunt CONFIDENȚIALE (decizia 26):
-- doar titularul contului le poate citi sau modifica; vizitatorii fără cont nu au acces.
-- La ștergerea contului, planul se șterge automat (on delete cascade).
-- ============================================================================

create table public.plans (
  user_id    uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  data       jsonb not null,
  updated_at timestamptz not null default now(),
  -- plasă de siguranță: un plan normal are câțiva KB
  constraint plans_data_size check (octet_length(data::text) <= 200000)
);

alter table public.plans enable row level security;

create policy "Plan propriu" on public.plans
  for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

revoke all on public.plans from anon, authenticated;
grant select, insert, update, delete on public.plans to authenticated;
