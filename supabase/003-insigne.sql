-- ============================================================================
-- Eu Știu! — Insignele (etapa 6)
-- Se rulează O SINGURĂ DATĂ în Supabase → SQL Editor → New query → Run
-- (după supabase/schema.sql și supabase/002-plan.sql).
--
-- Un rând pentru fiecare insignă câștigată, cu data câștigării. O insignă câștigată
-- rămâne câștigată (de exemplu, „Pregătit” nu se pierde când apar scenarii noi și scorul scade).
-- Doar titularul contului își vede / adaugă insignele; vizitatorii fără cont nu au acces.
-- La ștergerea contului, insignele se șterg automat (on delete cascade).
-- ============================================================================

create table public.achievements (
  user_id   uuid not null default auth.uid() references auth.users (id) on delete cascade,
  badge_id  text not null check (char_length(badge_id) <= 40),
  earned_at timestamptz not null default now(),
  primary key (user_id, badge_id)
);

alter table public.achievements enable row level security;

create policy "Insigne proprii" on public.achievements
  for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

revoke all on public.achievements from anon, authenticated;
grant select, insert, delete on public.achievements to authenticated;
