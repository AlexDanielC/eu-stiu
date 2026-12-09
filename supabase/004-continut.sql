-- ============================================================================
-- Eu Știu! — Conținutul creat din editor (etapa 7)
-- Se rulează O SINGURĂ DATĂ în Supabase → SQL Editor → New query → Run
-- (după schema.sql, 002-plan.sql și 003-insigne.sql).
--
-- Conținutul scris în proiect (src/data) rămâne în fișierele proiectului.
-- Aici stă DOAR ce se creează din editorul de pe site: categorii, lecții, scenarii.
-- Site-ul le combină pe cele două; ce se publică aici apare imediat pe site.
--
-- Fiecare rând păstrează obiectul întreg (coloana `data`), în exact aceeași formă
-- ca fișierele JSON din src/data, plus starea lui: ciornă / publicat / arhivat.
--
-- Siguranță:
--   • oricine (și fără cont) citește DOAR conținutul publicat;
--   • doar adminii (profiles.role = 'admin') văd ciornele / arhiva și pot scrie;
--   • ștergerea definitivă e posibilă doar din arhivă.
-- Rolul se verifică aici, în bază — nu doar în interfața site-ului.
-- ============================================================================

-- Este contul curent admin? (security definer: citește rolul chiar dacă profilul altcuiva nu e vizibil)
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;


create table public.content_items (
  id         text primary key check (id ~ '^[a-z0-9-]{3,60}$'),
  kind       text not null check (kind in ('category', 'lesson', 'scenario')),
  status     text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  -- Obiectul întreg (Category / Lesson / Scenario din src/types), max. ~500 kB
  data       jsonb not null check (jsonb_typeof(data) = 'object' and pg_column_size(data) < 500000),
  -- Ordinea categoriilor create din editor (apar după cele din proiect)
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid() references auth.users (id) on delete set null,
  -- id-ul din obiect trebuie să fie același cu cel al rândului
  check (data ->> 'id' = id)
);

-- Adresa (slug) e unică pentru fiecare tip de conținut
create unique index content_items_kind_slug_idx on public.content_items (kind, (data ->> 'slug'));
create index content_items_status_idx on public.content_items (status);

-- updated_at / updated_by se completează singure la fiecare modificare
create or replace function public.touch_content_item()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  new.updated_by := auth.uid();
  return new;
end;
$$;

create trigger content_items_touch
  before update on public.content_items
  for each row execute function public.touch_content_item();


alter table public.content_items enable row level security;

create policy "Conținut: publicat pentru toți, tot pentru admini" on public.content_items
  for select to anon, authenticated
  using (status = 'published' or (select public.is_admin()));

create policy "Conținut: adminii adaugă" on public.content_items
  for insert to authenticated
  with check ((select public.is_admin()));

create policy "Conținut: adminii modifică" on public.content_items
  for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Conținut: adminii șterg doar din arhivă" on public.content_items
  for delete to authenticated
  using ((select public.is_admin()) and status = 'archived');

revoke all on public.content_items from anon, authenticated;
grant select on public.content_items to anon, authenticated;
grant insert, update, delete on public.content_items to authenticated;
