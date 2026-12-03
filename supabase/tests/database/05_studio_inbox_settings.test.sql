-- Studio inbox and settings: only the artist reads, marks, deletes messages and
-- writes settings (including the per-language contact email). Visitors and
-- anon cannot, and anon can still read the public settings.
begin;
select plan(16);

insert into public.messages (id, name, email, message) values
  ('f0000000-0000-4000-8000-0000000000e1', 'Ana', 'ana@example.test', 'one'),
  ('f0000000-0000-4000-8000-0000000000e2', 'Bo', 'bo@example.test', 'two');

select col_type_is('public', 'messages', 'read_at', 'timestamp with time zone', 'messages keep a read time');
select col_type_is('public', 'settings_translations', 'contact_email', 'text', 'contact email lives per language');
select hasnt_column('public', 'settings', 'contact_email', 'the single contact email column is gone');

-- A signed-in visitor (not the artist).
set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","app_metadata":{}}',
  true
);
select is((select count(*)::int from public.messages), 0, 'a visitor sees no messages');
update public.messages set read_at = now() where id = 'f0000000-0000-4000-8000-0000000000e1';
delete from public.messages where id = 'f0000000-0000-4000-8000-0000000000e2';
update public.settings_translations set contact_email = 'hijack@example.test' where locale = 'en';
select throws_ok(
  $$insert into public.settings_translations (locale, contact_email) values ('en', 'x@example.test') on conflict (locale) do update set contact_email = 'hijack@example.test'$$,
  '42501', null, 'a visitor cannot upsert settings translations'
);

-- Anon.
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select throws_ok('select count(*) from public.messages', '42501', null, 'anon cannot read messages');
select ok((select count(*) from public.settings_translations where contact_email is not null) >= 1, 'anon reads the public contact emails');

-- The artist.
set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated","app_metadata":{"role":"artist"}}',
  true
);
select is((select count(*)::int from public.messages where read_at is null and id in ('f0000000-0000-4000-8000-0000000000e1', 'f0000000-0000-4000-8000-0000000000e2')), 2, 'the visitor changed nothing: both messages are still unread');
update public.messages set read_at = now() where id = 'f0000000-0000-4000-8000-0000000000e1';
select is((select count(*)::int from public.messages where read_at is not null and id = 'f0000000-0000-4000-8000-0000000000e1'), 1, 'the artist marks a message read');
update public.messages set read_at = null where id = 'f0000000-0000-4000-8000-0000000000e1';
select is((select read_at is null from public.messages where id = 'f0000000-0000-4000-8000-0000000000e1'), true, 'the artist marks it unread again');
delete from public.messages where id = 'f0000000-0000-4000-8000-0000000000e2';
select is((select count(*)::int from public.messages where id = 'f0000000-0000-4000-8000-0000000000e2'), 0, 'the artist deletes a message');
select throws_ok(
  $$insert into public.messages (name, email, message) values ('n', 'a@b.c', 'hi')$$,
  '42501', null, 'the artist still cannot insert messages (only the service role does)'
);

update public.settings_translations set contact_email = 'hola@example.test' where locale = 'es';
select is((select contact_email from public.settings_translations where locale = 'es'), 'hola@example.test', 'the artist writes the Spanish contact email');
update public.settings set artist_name = 'Dakola Test' where id;
select is((select artist_name from public.settings where id), 'Dakola Test', 'the artist writes settings');
select throws_ok(
  $$update public.settings_translations set contact_email = repeat('x', 321) where locale = 'en'$$,
  '23514', null, 'a contact email longer than 320 characters is rejected'
);

reset role;
select is((select contact_email from public.settings_translations where locale = 'en'), 'hello@dakola.studio', 'the visitor did not change the English contact email');

select * from finish();
rollback;
