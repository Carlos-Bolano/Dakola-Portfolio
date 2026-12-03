-- Contact form storage: only the service role writes messages (with ip_hash);
-- anon and signed-in non-artists get nothing, including the new ip_hash column.
begin;
select plan(8);

set local role service_role;
select lives_ok(
  $$insert into public.messages (name, email, project_type, message, locale, ip_hash)
    values ('Ana', 'ana@example.com', 'editorial', 'Hello', 'es', 'abc123')$$,
  'service role inserts a message with an ip_hash'
);
select is(
  (select count(*)::int from public.messages where ip_hash = 'abc123'),
  1,
  'service role counts messages by ip_hash'
);
select throws_ok(
  $$insert into public.messages (name, email, message, ip_hash) values ('n', 'a@b.c', 'hi', '')$$,
  '23514',
  null,
  'an empty ip_hash is rejected'
);

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select throws_ok(
  'select ip_hash from public.messages',
  '42501',
  null,
  'anon cannot read ip_hash'
);
select throws_ok(
  $$insert into public.messages (name, email, message, ip_hash) values ('n', 'a@b.c', 'hi', 'x')$$,
  '42501',
  null,
  'anon cannot insert messages with an ip_hash'
);

set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","app_metadata":{}}',
  true
);
select is(
  (select count(*)::int from public.messages),
  0,
  'a non-artist user sees no messages'
);
select throws_ok(
  $$insert into public.messages (name, email, message) values ('n', 'a@b.c', 'hi')$$,
  '42501',
  null,
  'a non-artist user cannot insert messages'
);

reset role;
select col_type_is('public', 'messages', 'ip_hash', 'text', 'ip_hash is a nullable text column');

select * from finish();
rollback;
