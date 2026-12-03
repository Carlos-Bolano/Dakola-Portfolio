-- A signed-in user who is NOT the artist (no app_metadata.role, and a spoofed user_metadata role).
begin;
select plan(15);

insert into public.artworks (id, plate_no, room, status) values
  ('f0000000-0000-4000-8000-0000000000a1', 9001, 'petrol', 'published'),
  ('f0000000-0000-4000-8000-0000000000a2', 9002, 'plum', 'draft');
insert into public.artwork_translations (artwork_id, locale, title, slug) values
  ('f0000000-0000-4000-8000-0000000000a2', 'en', 'Draft', 'test-draft');
insert into public.images (id, artwork_id, kind) values
  ('f0000000-0000-4000-8000-0000000000b1', 'f0000000-0000-4000-8000-0000000000a1', 'detail'),
  ('f0000000-0000-4000-8000-0000000000b2', 'f0000000-0000-4000-8000-0000000000a2', 'detail');
insert into public.image_translations (image_id, locale, caption) values
  ('f0000000-0000-4000-8000-0000000000b1', 'en', 'pub crop'),
  ('f0000000-0000-4000-8000-0000000000b2', 'en', 'draft crop');
insert into public.messages (name, email, message) values ('n', 'a@b.c', 'hi');
insert into public.events (kind, session_hash) values ('view', 'h');

set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","user_metadata":{"role":"artist"},"app_metadata":{}}',
  true
);

select is((select private.is_artist()), false, 'user_metadata role does not make an artist');
select is((select count(*)::int from public.artworks where id = 'f0000000-0000-4000-8000-0000000000a1'), 1, 'reads published artwork');
select is((select count(*)::int from public.artworks where id = 'f0000000-0000-4000-8000-0000000000a2'), 0, 'cannot read draft artwork');
select is((select count(*)::int from public.artwork_translations where slug = 'test-draft'), 0, 'cannot read draft translations');
select is((select count(*)::int from public.image_translations where caption in ('pub crop', 'draft crop')), 1, 'reads image translations of published artworks only');
select is((select count(*)::int from public.messages), 0, 'cannot read messages');
select is((select count(*)::int from public.events), 0, 'cannot read events');

select throws_ok(
  $$insert into public.artworks (room) values ('petrol')$$,
  '42501', null, 'cannot insert artworks'
);
select throws_ok(
  $$insert into public.image_translations (image_id, locale, caption) values ('f0000000-0000-4000-8000-0000000000b1', 'es', 'x')$$,
  '42501', null, 'cannot insert image translations'
);
select throws_ok(
  $$insert into public.settings (id, artist_name) values (true, 'x') on conflict (id) do update set artist_name = 'hijacked'$$,
  '42501', null, 'cannot write settings'
);
update public.artworks set sort = 99 where id = 'f0000000-0000-4000-8000-0000000000a1';
select is((select sort from public.artworks where id = 'f0000000-0000-4000-8000-0000000000a1'), 0, 'update affects no rows');
delete from public.artworks where id = 'f0000000-0000-4000-8000-0000000000a1';
select is((select count(*)::int from public.artworks where id = 'f0000000-0000-4000-8000-0000000000a1'), 1, 'delete affects no rows');
update public.messages set read_at = now();
reset role;
select is((select count(*)::int from public.messages where read_at is not null), 0, 'cannot mark messages read');
set local role authenticated;
select throws_ok(
  $$insert into storage.objects (bucket_id, name) values ('originals', 'x.png')$$,
  '42501', null, 'cannot upload to originals'
);
select throws_ok(
  $$insert into storage.objects (bucket_id, name) values ('media', 'x.png')$$,
  '42501', null, 'cannot upload to media'
);

reset role;
select * from finish();
rollback;
