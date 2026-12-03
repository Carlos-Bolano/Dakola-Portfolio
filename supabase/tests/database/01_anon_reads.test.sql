-- anon: published rows only; no access to events, messages, original paths or writes.
begin;
select plan(29);

-- Fixtures (inserted as the postgres role, rolled back at the end)
insert into public.collections (id, room, published) values
  ('f0000000-0000-4000-8000-0000000000c1', 'petrol', true),
  ('f0000000-0000-4000-8000-0000000000c2', 'plum', false);
insert into public.collection_translations (collection_id, locale, name, slug, description) values
  ('f0000000-0000-4000-8000-0000000000c1', 'en', 'Pub', 'test-pub-collection', 'd'),
  ('f0000000-0000-4000-8000-0000000000c2', 'en', 'Hidden', 'test-hidden-collection', 'd');

insert into public.artworks (id, plate_no, room, status, downloads_enabled) values
  ('f0000000-0000-4000-8000-0000000000a1', 9001, 'petrol', 'published', true),
  ('f0000000-0000-4000-8000-0000000000a2', 9002, 'plum', 'draft', true),
  ('f0000000-0000-4000-8000-0000000000a3', 9003, 'sage', 'published', false);
insert into public.artwork_translations (artwork_id, locale, title, slug) values
  ('f0000000-0000-4000-8000-0000000000a1', 'en', 'Pub', 'test-pub'),
  ('f0000000-0000-4000-8000-0000000000a2', 'en', 'Draft', 'test-draft'),
  ('f0000000-0000-4000-8000-0000000000a3', 'en', 'Pub no dl', 'test-pub-no-dl');

update public.artwork_translations set category = 'Cat', medium = 'Gouache', tools = 'Brushes' where slug = 'test-pub';

insert into public.sketches (id, room, published) values
  ('f0000000-0000-4000-8000-0000000000e1', 'sage', true),
  ('f0000000-0000-4000-8000-0000000000e2', 'sage', false);
insert into public.sketch_translations (sketch_id, locale, caption) values
  ('f0000000-0000-4000-8000-0000000000e1', 'en', 'visible'),
  ('f0000000-0000-4000-8000-0000000000e2', 'en', 'hidden');

insert into public.images (id, artwork_id, sketch_id, kind, original_path) values
  ('f0000000-0000-4000-8000-0000000000b1', 'f0000000-0000-4000-8000-0000000000a1', null, 'main', 'o/1.png'),
  ('f0000000-0000-4000-8000-0000000000b2', 'f0000000-0000-4000-8000-0000000000a2', null, 'main', 'o/2.png'),
  ('f0000000-0000-4000-8000-0000000000b3', null, 'f0000000-0000-4000-8000-0000000000e1', 'sketch', 'o/3.png'),
  ('f0000000-0000-4000-8000-0000000000b4', null, 'f0000000-0000-4000-8000-0000000000e2', 'sketch', 'o/4.png');

insert into public.image_translations (image_id, locale, caption, alt) values
  ('f0000000-0000-4000-8000-0000000000b1', 'en', 'pub crop', 'a'),
  ('f0000000-0000-4000-8000-0000000000b2', 'en', 'draft crop', 'a'),
  ('f0000000-0000-4000-8000-0000000000b3', 'en', 'sketch visible', 'a'),
  ('f0000000-0000-4000-8000-0000000000b4', 'en', 'sketch hidden', 'a');

insert into public.downloads (artwork_id, kind, path, enabled) values
  ('f0000000-0000-4000-8000-0000000000a1', 'phone', 'd/1.png', true),
  ('f0000000-0000-4000-8000-0000000000a1', 'desktop', 'd/2.png', false),
  ('f0000000-0000-4000-8000-0000000000a2', 'phone', 'd/3.png', true),
  ('f0000000-0000-4000-8000-0000000000a3', 'phone', 'd/4.png', true);

insert into public.events (kind, artwork_id, session_hash)
  values ('view', 'f0000000-0000-4000-8000-0000000000a1', 'h');
insert into public.messages (name, email, message) values ('n', 'a@b.c', 'hi');

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

select is((select count(*)::int from public.artworks where id = 'f0000000-0000-4000-8000-0000000000a1'), 1, 'anon reads a published artwork');
select is((select count(*)::int from public.artworks where id = 'f0000000-0000-4000-8000-0000000000a2'), 0, 'anon cannot read a draft artwork');
select is((select count(*)::int from public.artwork_translations where slug = 'test-pub'), 1, 'anon reads translations of a published artwork');
select is((select medium from public.artwork_translations where slug = 'test-pub'), 'Gouache', 'anon reads the translated medium');
select is((select category || '/' || tools from public.artwork_translations where slug = 'test-pub'), 'Cat/Brushes', 'anon reads the translated category and tools');
select is((select count(*)::int from public.artwork_translations where slug = 'test-draft'), 0, 'anon cannot read translations of a draft');
select is((select count(*)::int from public.collections where id = 'f0000000-0000-4000-8000-0000000000c1'), 1, 'anon reads a published collection');
select is((select count(*)::int from public.collections where id = 'f0000000-0000-4000-8000-0000000000c2'), 0, 'anon cannot read an unpublished collection');
select is((select count(*)::int from public.collection_translations where slug like 'test-%-collection'), 1, 'anon reads only translations of published collections');
select is((select count(*)::int from public.sketches where id in ('f0000000-0000-4000-8000-0000000000e1', 'f0000000-0000-4000-8000-0000000000e2')), 1, 'anon reads only published sketches');
select is((select count(*)::int from public.sketch_translations where caption in ('visible', 'hidden')), 1, 'anon reads only translations of published sketches');
select is((select count(*)::int from public.images where id in ('f0000000-0000-4000-8000-0000000000b1', 'f0000000-0000-4000-8000-0000000000b2')), 1, 'anon reads images of published artworks only');
select is((select count(*)::int from public.images where id in ('f0000000-0000-4000-8000-0000000000b3', 'f0000000-0000-4000-8000-0000000000b4')), 1, 'anon reads images of published sketches only');
select is((select count(*)::int from public.downloads where artwork_id in ('f0000000-0000-4000-8000-0000000000a1', 'f0000000-0000-4000-8000-0000000000a2', 'f0000000-0000-4000-8000-0000000000a3')), 1, 'anon reads only enabled downloads of published artworks with downloads on');
select is((select count(*)::int from public.image_translations where caption in ('pub crop', 'draft crop')), 1, 'anon reads translations of images of published artworks only');
select is((select count(*)::int from public.image_translations where caption in ('sketch visible', 'sketch hidden')), 1, 'anon reads translations of images of published sketches only');
select ok((select count(*) from public.settings) >= 1, 'anon reads settings');
select ok((select count(*) from public.settings_translations) >= 1, 'anon reads settings translations');

select throws_ok($$insert into public.image_translations (image_id, locale, caption) values ('f0000000-0000-4000-8000-0000000000b1', 'es', 'x')$$, '42501', null, 'anon cannot insert image translations');
select throws_ok('select original_path from public.images', '42501', null, 'anon cannot read original paths');
select throws_ok('select 1 from public.events', '42501', null, 'anon cannot read events');
select throws_ok('select 1 from public.messages', '42501', null, 'anon cannot read messages');
select throws_ok($$insert into public.events (kind, session_hash) values ('view', 'x')$$, '42501', null, 'anon cannot insert events');
select throws_ok($$insert into public.messages (name, email, message) values ('n', 'a@b.c', 'hi')$$, '42501', null, 'anon cannot insert messages');
select throws_ok($$insert into public.artworks (room) values ('petrol')$$, '42501', null, 'anon cannot insert artworks');
select throws_ok($$update public.artworks set sort = 99$$, '42501', null, 'anon cannot update artworks');
select throws_ok($$delete from public.collections$$, '42501', null, 'anon cannot delete collections');
select throws_ok('select private.is_artist()', '42501', null, 'anon cannot call the private artist check');
select throws_ok(
  $$insert into storage.objects (bucket_id, name) values ('media', 'x.png')$$,
  '42501', null, 'anon cannot upload to media'
);

reset role;
select * from finish();
rollback;
