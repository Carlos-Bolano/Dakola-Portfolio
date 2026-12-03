-- Analytics: events are written only through record_event (service role), one
-- view per session, artwork and UTC day, one download per session, artwork, kind
-- and day. Only the artist reads the aggregates; visitors and anon get nothing.
begin;
select plan(24);

select col_type_is('public', 'events', 'download_kind', 'download_kind', 'events know which file was downloaded');

-- Fixtures: a published artwork with downloads enabled, a draft, one with downloads off.
insert into public.artworks (id, room, status, downloads_enabled, published_at) values
  ('f1000000-0000-4000-8000-000000000001', 'sage', 'published', true, now()),
  ('f1000000-0000-4000-8000-000000000002', 'sage', 'draft', true, null),
  ('f1000000-0000-4000-8000-000000000003', 'sage', 'published', false, now());
insert into public.downloads (artwork_id, kind, path, enabled) values
  ('f1000000-0000-4000-8000-000000000001', 'phone', 'downloads/a-phone.jpg', true),
  ('f1000000-0000-4000-8000-000000000001', 'print', 'downloads/a-print.jpg', false),
  ('f1000000-0000-4000-8000-000000000003', 'phone', 'downloads/c-phone.jpg', true);

-- Service role: record_event validates and de-duplicates ----------------------
set local role service_role;

select is(
  public.record_event('view', 'f1000000-0000-4000-8000-000000000001', 'sess-a'),
  true, 'a first view is recorded');
select is(
  public.record_event('view', 'f1000000-0000-4000-8000-000000000001', 'sess-a'),
  false, 'the same session viewing the same artwork the same day is not recorded again');
select is(
  public.record_event('view', 'f1000000-0000-4000-8000-000000000001', 'sess-b'),
  true, 'another session is recorded');
select is(
  public.record_event('view', 'f1000000-0000-4000-8000-000000000002', 'sess-a'),
  false, 'a draft artwork is never counted');
select is(
  public.record_event('view', 'f1000000-0000-4000-8000-0000000000ff', 'sess-a'),
  false, 'an unknown artwork is never counted');
select is(
  public.record_event('download', 'f1000000-0000-4000-8000-000000000001', 'sess-a', 'phone'),
  true, 'a first download is recorded');
select is(
  public.record_event('download', 'f1000000-0000-4000-8000-000000000001', 'sess-a', 'phone'),
  false, 'the same download is de-duplicated');
select is(
  public.record_event('download', 'f1000000-0000-4000-8000-000000000001', 'sess-a', 'desktop'),
  false, 'a download that does not exist is not counted');
select is(
  public.record_event('download', 'f1000000-0000-4000-8000-000000000001', 'sess-a', 'print'),
  false, 'a disabled download is not counted');
select is(
  public.record_event('download', 'f1000000-0000-4000-8000-000000000003', 'sess-a', 'phone'),
  false, 'downloads switched off on the artwork are not counted');
select is(
  public.record_event('download', 'f1000000-0000-4000-8000-000000000001', 'sess-a'),
  false, 'a download without a kind is not counted');
select is(
  public.record_event('view', 'f1000000-0000-4000-8000-000000000001', ''),
  false, 'an empty session hash is not counted');
select is(
  (select count(*)::int from public.events where artwork_id = 'f1000000-0000-4000-8000-000000000001'),
  3, 'exactly the accepted events are stored');

-- Anon and visitors cannot write or read ------------------------------------------
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select throws_ok(
  $$select public.record_event('view', 'f1000000-0000-4000-8000-000000000001', 'sess-x')$$,
  '42501', null, 'anon cannot record events');
select throws_ok('select count(*) from public.events', '42501', null, 'anon cannot read events');
select throws_ok(
  $$select * from public.analytics_artwork_totals(null)$$,
  '42501', null, 'anon cannot read the aggregates');

set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","app_metadata":{}}',
  true
);
select throws_ok(
  $$select public.record_event('view', 'f1000000-0000-4000-8000-000000000001', 'sess-x')$$,
  '42501', null, 'a signed-in visitor cannot record events');
select is(
  (select count(*)::int from public.analytics_artwork_totals(null)),
  0, 'a visitor sees no per-artwork totals');
select is(
  (select count(*)::int from public.analytics_daily(null)),
  0, 'a visitor sees no daily series');

-- The artist ------------------------------------------------------------------------
select set_config(
  'request.jwt.claims',
  '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated","app_metadata":{"role":"artist"}}',
  true
);
select results_eq(
  $$select views::int, downloads::int from public.analytics_artwork_totals(null)
    where artwork_id = 'f1000000-0000-4000-8000-000000000001'$$,
  $$values (2, 1)$$,
  'the artist sees views and downloads per artwork');
select results_eq(
  $$select sum(views)::int, sum(downloads)::int from public.analytics_daily(null)$$,
  $$select count(*) filter (where kind = 'view')::int, count(*) filter (where kind = 'download')::int from public.events$$,
  'the daily series adds up to the stored events');
select is(
  (select count(*)::int from public.analytics_daily(now() + interval '1 day')),
  0, 'the since argument limits the series');
select throws_ok(
  $$select public.record_event('view', 'f1000000-0000-4000-8000-000000000001', 'sess-y')$$,
  '42501', null, 'not even the artist account can record events: the server does');

select * from finish();
