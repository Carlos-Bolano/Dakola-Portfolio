-- Per-language caption and alt text for images (process steps, detail crops).
-- Visibility follows the image's parent: public reads translations of images
-- of published artworks; only the artist writes.

create table public.image_translations (
  image_id uuid not null references public.images (id) on delete cascade,
  locale public.locale not null,
  caption text not null default '',
  alt text not null default '',
  primary key (image_id, locale)
);

alter table public.image_translations enable row level security;

-- New tables inherit Supabase default grants: start from nothing, then grant.
revoke all on public.image_translations from anon, authenticated;
grant select on public.image_translations to anon;
grant select, insert, update, delete on public.image_translations to authenticated;

create policy "public reads translations of images of published parents" on public.image_translations
  for select to anon, authenticated
  using (exists (
    select 1 from public.images i
    where i.id = image_translations.image_id
      and (
        (i.artwork_id is not null and exists (
          select 1 from public.artworks a
          where a.id = i.artwork_id and a.status = 'published'
        ))
        or (i.sketch_id is not null and exists (
          select 1 from public.sketches s
          where s.id = i.sketch_id and s.published
        ))
      )
  ));

create policy "artist manages image translations" on public.image_translations
  for all to authenticated
  using ((select private.is_artist())) with check ((select private.is_artist()));
