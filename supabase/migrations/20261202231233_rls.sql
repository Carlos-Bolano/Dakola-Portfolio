-- Row level security and grants.
-- Reads: anon sees published rows only. Writes: only the artist.
-- events and messages have no anon access; server routes write them with the service role.

-- The artist is the single account whose app_metadata.role is 'artist'.
-- app_metadata is only writable server-side (never user_metadata).
create function private.is_artist()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select auth.jwt()) -> 'app_metadata' ->> 'role', '') = 'artist';
$$;

revoke all on function private.is_artist() from public;
grant usage on schema private to authenticated;
grant execute on function private.is_artist() to authenticated;

-- Grants ----------------------------------------------------------------
-- Start from nothing, then grant explicitly. RLS decides which rows.

revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;

grant select on
  public.artworks, public.artwork_translations,
  public.collections, public.collection_translations,
  public.sketches, public.sketch_translations,
  public.downloads, public.settings, public.settings_translations
to anon;

-- anon never sees the private original path.
grant select (id, artwork_id, sketch_id, kind, sort, variants, width, height, created_at)
  on public.images to anon;

grant select, insert, update, delete on
  public.artworks, public.artwork_translations,
  public.collections, public.collection_translations,
  public.sketches, public.sketch_translations,
  public.images, public.downloads,
  public.settings, public.settings_translations
to authenticated;

-- Row-level policies still limit these to the artist.
grant select on public.events to authenticated;
grant select, update, delete on public.messages to authenticated;

-- Enable RLS --------------------------------------------------------------

alter table public.artworks enable row level security;
alter table public.artwork_translations enable row level security;
alter table public.collections enable row level security;
alter table public.collection_translations enable row level security;
alter table public.sketches enable row level security;
alter table public.sketch_translations enable row level security;
alter table public.images enable row level security;
alter table public.downloads enable row level security;
alter table public.events enable row level security;
alter table public.messages enable row level security;
alter table public.settings enable row level security;
alter table public.settings_translations enable row level security;

-- Public reads (published parents only) -------------------------------------

create policy "public reads published artworks" on public.artworks
  for select to anon, authenticated
  using (status = 'published');

create policy "public reads translations of published artworks" on public.artwork_translations
  for select to anon, authenticated
  using (exists (
    select 1 from public.artworks a
    where a.id = artwork_translations.artwork_id and a.status = 'published'
  ));

create policy "public reads published collections" on public.collections
  for select to anon, authenticated
  using (published);

create policy "public reads translations of published collections" on public.collection_translations
  for select to anon, authenticated
  using (exists (
    select 1 from public.collections c
    where c.id = collection_translations.collection_id and c.published
  ));

create policy "public reads published sketches" on public.sketches
  for select to anon, authenticated
  using (published);

create policy "public reads translations of published sketches" on public.sketch_translations
  for select to anon, authenticated
  using (exists (
    select 1 from public.sketches s
    where s.id = sketch_translations.sketch_id and s.published
  ));

create policy "public reads images of published parents" on public.images
  for select to anon, authenticated
  using (
    (artwork_id is not null and exists (
      select 1 from public.artworks a
      where a.id = images.artwork_id and a.status = 'published'
    ))
    or (sketch_id is not null and exists (
      select 1 from public.sketches s
      where s.id = images.sketch_id and s.published
    ))
  );

create policy "public reads enabled downloads of published artworks" on public.downloads
  for select to anon, authenticated
  using (
    enabled and exists (
      select 1 from public.artworks a
      where a.id = downloads.artwork_id and a.status = 'published' and a.downloads_enabled
    )
  );

create policy "public reads settings" on public.settings
  for select to anon, authenticated
  using (true);

create policy "public reads settings translations" on public.settings_translations
  for select to anon, authenticated
  using (true);

-- Artist: full access (reads include drafts) ------------------------------------

create policy "artist manages artworks" on public.artworks
  for all to authenticated
  using ((select private.is_artist())) with check ((select private.is_artist()));

create policy "artist manages artwork translations" on public.artwork_translations
  for all to authenticated
  using ((select private.is_artist())) with check ((select private.is_artist()));

create policy "artist manages collections" on public.collections
  for all to authenticated
  using ((select private.is_artist())) with check ((select private.is_artist()));

create policy "artist manages collection translations" on public.collection_translations
  for all to authenticated
  using ((select private.is_artist())) with check ((select private.is_artist()));

create policy "artist manages sketches" on public.sketches
  for all to authenticated
  using ((select private.is_artist())) with check ((select private.is_artist()));

create policy "artist manages sketch translations" on public.sketch_translations
  for all to authenticated
  using ((select private.is_artist())) with check ((select private.is_artist()));

create policy "artist manages images" on public.images
  for all to authenticated
  using ((select private.is_artist())) with check ((select private.is_artist()));

create policy "artist manages downloads" on public.downloads
  for all to authenticated
  using ((select private.is_artist())) with check ((select private.is_artist()));

create policy "artist manages settings" on public.settings
  for all to authenticated
  using ((select private.is_artist())) with check ((select private.is_artist()));

create policy "artist manages settings translations" on public.settings_translations
  for all to authenticated
  using ((select private.is_artist())) with check ((select private.is_artist()));

-- Inbox and analytics: artist reads; inserts come from the service role only ----

create policy "artist reads events" on public.events
  for select to authenticated
  using ((select private.is_artist()));

create policy "artist reads messages" on public.messages
  for select to authenticated
  using ((select private.is_artist()));

create policy "artist updates messages" on public.messages
  for update to authenticated
  using ((select private.is_artist())) with check ((select private.is_artist()));

create policy "artist deletes messages" on public.messages
  for delete to authenticated
  using ((select private.is_artist()));
