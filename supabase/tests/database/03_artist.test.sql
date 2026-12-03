-- The artist (app_metadata.role = 'artist') can read drafts and write everything.
begin;
select plan(21);

insert into public.artworks (id, plate_no, room, status) values
  ('f0000000-0000-4000-8000-0000000000a2', 9002, 'plum', 'draft');
insert into public.messages (id, name, email, message) values
  ('f0000000-0000-4000-8000-0000000000d1', 'n', 'a@b.c', 'hi');
insert into public.events (kind, session_hash) values ('view', 'h');

select is((select count(*)::int from storage.buckets where id = 'originals' and not public), 1, 'originals bucket is private');
select is((select count(*)::int from storage.buckets where id = 'media' and public), 1, 'media bucket is public');

set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated","app_metadata":{"role":"artist"}}',
  true
);

select is((select private.is_artist()), true, 'app_metadata role artist is recognized');
select is((select count(*)::int from public.artworks where id = 'f0000000-0000-4000-8000-0000000000a2'), 1, 'reads draft artworks');
select is((select count(*)::int from public.messages where id = 'f0000000-0000-4000-8000-0000000000d1'), 1, 'reads messages');
select ok((select count(*) from public.events) >= 1, 'reads events');

select lives_ok(
  $$insert into public.artworks (id, room) values ('f0000000-0000-4000-8000-0000000000a9', 'sage')$$,
  'inserts an artwork'
);
select ok(
  (select plate_no from public.artworks where id = 'f0000000-0000-4000-8000-0000000000a9') is not null,
  'plate number is assigned automatically'
);
select lives_ok(
  $$insert into public.artwork_translations (artwork_id, locale, title, slug)
    values ('f0000000-0000-4000-8000-0000000000a9', 'en', 'New', 'test-artist-new')$$,
  'inserts a translation'
);
update public.artwork_translations set category = 'Diseño', medium = 'Gouache', tools = 'Pinceles' where slug = 'test-artist-new';
select is((select medium || '/' || category || '/' || tools from public.artwork_translations where slug = 'test-artist-new'), 'Gouache/Diseño/Pinceles', 'writes translated medium, category and tools');
select throws_ok($$select medium from public.artworks$$, '42703', null, 'medium no longer lives on artworks');
update public.artworks set status = 'published', sort = 5 where id = 'f0000000-0000-4000-8000-0000000000a9';
select is((select sort from public.artworks where id = 'f0000000-0000-4000-8000-0000000000a9'), 5, 'updates an artwork');
select isnt(
  (select updated_at from public.artworks where id = 'f0000000-0000-4000-8000-0000000000a9'),
  null, 'updated_at is maintained'
);
select throws_ok(
  $$insert into public.artwork_translations (artwork_id, locale, title, slug)
    values ('f0000000-0000-4000-8000-0000000000a2', 'en', 'Dup', 'test-artist-new')$$,
  '23505', null, 'slug is unique per locale'
);
select lives_ok(
  $$with img as (
      insert into public.images (artwork_id, kind) values ('f0000000-0000-4000-8000-0000000000a2', 'detail') returning id
    )
    insert into public.image_translations (image_id, locale, caption) select id, 'en', 'draft crop' from img$$,
  'inserts an image translation for a draft artwork'
);
select is((select count(*)::int from public.image_translations where caption = 'draft crop'), 1, 'reads image translations of drafts');
select throws_ok(
  $$insert into public.images (artwork_id, sketch_id, kind) values (null, null, 'main')$$,
  '23514', null, 'an image needs exactly one owner'
);
update public.messages set read_at = now() where id = 'f0000000-0000-4000-8000-0000000000d1';
select isnt((select read_at from public.messages where id = 'f0000000-0000-4000-8000-0000000000d1'), null, 'marks a message read');
delete from public.artworks where id = 'f0000000-0000-4000-8000-0000000000a9';
select is((select count(*)::int from public.artworks where id = 'f0000000-0000-4000-8000-0000000000a9'), 0, 'deletes an artwork');
select lives_ok(
  $$insert into storage.objects (bucket_id, name, owner_id) values ('originals', 'test/x.png', '22222222-2222-4222-8222-222222222222')$$,
  'uploads to originals'
);
select lives_ok(
  $$insert into storage.objects (bucket_id, name, owner_id) values ('media', 'test/x.png', '22222222-2222-4222-8222-222222222222')$$,
  'uploads to media'
);

reset role;
select * from finish();
rollback;
