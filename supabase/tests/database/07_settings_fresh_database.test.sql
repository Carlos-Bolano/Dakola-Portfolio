-- A fresh production database has no settings rows (seed.sql never runs there):
-- the artist's first save must create them, a visitor must not, and anon reads
-- an empty result instead of failing.
begin;
select plan(7);

-- Start from an empty database (rolled back at the end).
delete from public.settings_translations;
delete from public.settings;

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select count(*)::int from public.settings), 0, 'anon reads no settings rows without failing');
select is((select count(*)::int from public.settings_translations), 0, 'anon reads no translations without failing');

set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","app_metadata":{}}',
  true
);
select throws_ok(
  $$insert into public.settings (id, artist_name, default_locale) values (true, 'X', 'en') on conflict (id) do update set artist_name = 'X'$$,
  '42501', null, 'a visitor cannot create the settings row'
);

select set_config(
  'request.jwt.claims',
  '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated","app_metadata":{"role":"artist"}}',
  true
);
insert into public.settings (id, artist_name, instagram, default_locale)
values (true, 'DAKOLA', '@dakola', 'es')
on conflict (id) do update set artist_name = excluded.artist_name, instagram = excluded.instagram, default_locale = excluded.default_locale;
insert into public.settings_translations (locale, tagline, site_title, site_description, contact_email) values
  ('en', 'T', 'S', 'D', 'hello@x.test'),
  ('es', 'T', 'S', 'D', 'hola@x.test')
on conflict (locale) do update set tagline = excluded.tagline, contact_email = excluded.contact_email;
select is((select count(*)::int from public.settings), 1, 'the artist creates the settings row');
select is((select count(*)::int from public.settings_translations), 2, 'the artist creates both translations');

-- A second save updates the same rows.
insert into public.settings (id, artist_name, default_locale)
values (true, 'Renamed', 'en')
on conflict (id) do update set artist_name = excluded.artist_name, default_locale = excluded.default_locale;
select is((select artist_name from public.settings), 'Renamed', 'a second save updates the singleton');
select is((select instagram from public.settings), '@dakola', 'columns the upsert does not name stay as they were');

select * from finish();
rollback;
