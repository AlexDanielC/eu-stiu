-- ============================================================================
-- Eu Știu! — Imaginile încărcate din editor (etapa 7b)
-- Se rulează O SINGURĂ DATĂ în Supabase → SQL Editor → New query → Run
-- (după 004-continut.sql, care creează funcția is_admin()).
--
-- Un „bucket” (dosar) public în Supabase Storage, numit „continut”: imaginile din lecții
-- și scenarii se văd de oricine (ca restul site-ului), dar doar adminii pot încărca,
-- înlocui sau șterge. Editorul micșorează imaginile înainte de încărcare (max. 1600 px)
-- și le salvează ca WebP / JPEG / PNG; fișierele SVG se transformă în imagini obișnuite.
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('continut', 'continut', true, 3145728, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Lista imaginilor (galeria din editor): doar adminii. Afișarea pe site merge prin adresa publică, fără listă.
create policy "Imagini: adminii văd lista" on storage.objects
  for select to authenticated
  using (bucket_id = 'continut' and (select public.is_admin()));

create policy "Imagini: adminii încarcă" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'continut' and (select public.is_admin()));

create policy "Imagini: adminii înlocuiesc" on storage.objects
  for update to authenticated
  using (bucket_id = 'continut' and (select public.is_admin()))
  with check (bucket_id = 'continut' and (select public.is_admin()));

create policy "Imagini: adminii șterg" on storage.objects
  for delete to authenticated
  using (bucket_id = 'continut' and (select public.is_admin()));
