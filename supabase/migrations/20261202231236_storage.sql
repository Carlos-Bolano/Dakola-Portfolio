-- Storage buckets: `originals` is private, `media` is public-read (derivatives
-- and enabled downloads). Only the artist can write. Public objects in `media`
-- are served by URL without any SELECT policy.

insert into storage.buckets (id, name, public)
values
  ('originals', 'originals', false),
  ('media', 'media', true)
on conflict (id) do update set public = excluded.public;

-- Upsert needs INSERT + SELECT + UPDATE, so the artist gets all four.
create policy "artist reads originals and media" on storage.objects
  for select to authenticated
  using (bucket_id in ('originals', 'media') and (select private.is_artist()));

create policy "artist uploads originals and media" on storage.objects
  for insert to authenticated
  with check (bucket_id in ('originals', 'media') and (select private.is_artist()));

create policy "artist updates originals and media" on storage.objects
  for update to authenticated
  using (bucket_id in ('originals', 'media') and (select private.is_artist()))
  with check (bucket_id in ('originals', 'media') and (select private.is_artist()));

create policy "artist deletes originals and media" on storage.objects
  for delete to authenticated
  using (bucket_id in ('originals', 'media') and (select private.is_artist()));
