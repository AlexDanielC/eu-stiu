-- ============================================================================
-- Eu Știu! — baza de date (Supabase), etapa 5a
-- Se rulează O SINGURĂ DATĂ în Supabase → SQL Editor → New query → Run.
--
-- Ce conține: profilurile utilizatorilor și datele lor (progres la lecții,
-- rezultate la scenarii, runde). Lecțiile și scenariile rămân în fișierele
-- proiectului până la etapa 7.
--
-- Siguranță (decizia 26): fiecare tabel are reguli de acces (RLS) — un utilizator
-- autentificat își vede și își modifică DOAR propriile rânduri. Vizitatorii fără
-- cont (rolul `anon`) nu au acces la niciun tabel.
-- ============================================================================


-- ——— Profiluri ——————————————————————————————————————————————————————————————
-- Câte unul pentru fiecare cont, creat automat la înregistrare (vezi trigger-ul).
-- Rolul (user / admin) NU poate fi schimbat de utilizator: doar numele.
-- Admin nou: SQL Editor →
--   update public.profiles set role = 'admin'
--   where id = (select id from auth.users where email = 'adresa@exemplu.ro');

create table public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  name       text not null default '' check (char_length(name) <= 80),
  role       text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Profil propriu: citire" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);

create policy "Profil propriu: modificare" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (name) on public.profiles to authenticated;

-- Profil creat automat pentru fiecare cont nou (email + parolă sau Google).
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, name)
  values (
    new.id,
    left(coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
      nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
      ''
    ), 80)
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();


-- ——— Progresul la lecții ————————————————————————————————————————————————————

create table public.lesson_progress (
  user_id         uuid not null default auth.uid() references auth.users (id) on delete cascade,
  lesson_id       text not null,
  done_blocks     text[] not null default '{}',
  quiz_scores     jsonb not null default '{}',
  completed       boolean not null default false,
  attempts        integer not null default 0 check (attempts >= 0),
  last_attempt_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);


-- ——— Cel mai bun rezultat la fiecare scenariu ————————————————————————————————

create table public.scenario_results (
  user_id         uuid not null default auth.uid() references auth.users (id) on delete cascade,
  scenario_id     text not null,
  best_correct    boolean not null,
  best_time_sec   integer check (best_time_sec >= 0),  -- null = timpul a expirat
  attempts        integer not null default 1 check (attempts >= 0),
  last_attempt_at timestamptz not null default now(),
  primary key (user_id, scenario_id)
);


-- ——— Rundele terminate ——————————————————————————————————————————————————————

create table public.rounds (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  category_id text,                                     -- null = rundă amestecată
  total       integer not null check (total >= 0),
  correct     integer not null check (correct >= 0 and correct <= total),
  finished_at timestamptz not null default now()
);

create index rounds_user_finished_idx on public.rounds (user_id, finished_at desc);


-- ——— Reguli de acces comune: fiecare își vede / modifică doar rândurile lui ———

alter table public.lesson_progress  enable row level security;
alter table public.scenario_results enable row level security;
alter table public.rounds           enable row level security;

create policy "Date proprii" on public.lesson_progress
  for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy "Date proprii" on public.scenario_results
  for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy "Date proprii" on public.rounds
  for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

revoke all on public.lesson_progress, public.scenario_results, public.rounds from anon, authenticated;
grant select, insert, update, delete on public.lesson_progress, public.scenario_results, public.rounds to authenticated;


-- ——— „Șterge contul și toate datele” (decizia 27) ————————————————————————————
-- Șterge contul utilizatorului care face cererea; datele lui dispar automat
-- (on delete cascade). Nu poate șterge contul altcuiva.

create function public.delete_own_account()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from auth.users where id = auth.uid();
$$;

revoke execute on function public.delete_own_account() from public, anon;
grant execute on function public.delete_own_account() to authenticated;
