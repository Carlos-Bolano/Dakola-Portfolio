-- Analytics: privacy-friendly view and download counting.
--
-- Events carry only a keyed hash of an anonymous session id (see
-- src/modules/analytics): no IP, no user agent, no personal data. Rows are
-- written by `record_event` through the server's service-role client; the
-- artist reads aggregates through two functions that run with the caller's
-- rights, so the existing "artist reads events" policy decides who sees what.

-- Which file was downloaded (null for views).
alter table public.events add column download_kind public.download_kind;

alter table public.events
  add constraint events_download_kind_matches_kind
  check ((kind = 'download') = (download_kind is not null));

-- UTC calendar day of the event: the de-duplication window and the chart bucket.
alter table public.events
  add column day date generated always as ((created_at at time zone 'utc')::date) stored;

alter table public.events
  add constraint events_session_hash_not_empty
  check (char_length(session_hash) between 1 and 128);

-- At most one view per session, artwork and day; one download per session,
-- artwork, file kind and day. A repeat inside that window is simply ignored.
create unique index events_one_view_per_day_idx
  on public.events (session_hash, artwork_id, day)
  where kind = 'view';
create unique index events_one_download_per_day_idx
  on public.events (session_hash, artwork_id, download_kind, day)
  where kind = 'download';

-- Writing -------------------------------------------------------------------

-- Records one event if it is valid and new. Returns true when a row was stored.
-- Valid: the artwork is published; a download also needs an enabled file on an
-- artwork with downloads switched on.
create function public.record_event(
  p_kind public.event_kind,
  p_artwork_id uuid,
  p_session_hash text,
  p_download_kind public.download_kind default null
)
returns boolean
language plpgsql
set search_path = ''
as $$
declare
  stored integer;
begin
  if p_session_hash is null or p_session_hash = '' or p_artwork_id is null then
    return false;
  end if;
  if (p_kind = 'download') <> (p_download_kind is not null) then
    return false;
  end if;

  if not exists (
    select 1 from public.artworks a
    where a.id = p_artwork_id and a.status = 'published'
      and (p_kind = 'view' or (
        a.downloads_enabled and exists (
          select 1 from public.downloads d
          where d.artwork_id = a.id and d.kind = p_download_kind and d.enabled
        )
      ))
  ) then
    return false;
  end if;

  insert into public.events (kind, artwork_id, download_kind, session_hash)
  values (p_kind, p_artwork_id, p_download_kind, p_session_hash)
  on conflict do nothing;
  get diagnostics stored = row_count;
  return stored > 0;
end;
$$;

revoke all on function public.record_event(public.event_kind, uuid, text, public.download_kind)
  from public, anon, authenticated;
grant execute on function public.record_event(public.event_kind, uuid, text, public.download_kind)
  to service_role;

-- Reading (artist only, through RLS) -------------------------------------------

-- Views and downloads per artwork since `p_since` (all time when null).
create function public.analytics_artwork_totals(p_since timestamptz default null)
returns table (artwork_id uuid, views bigint, downloads bigint)
language sql
stable
set search_path = ''
as $$
  select e.artwork_id,
         count(*) filter (where e.kind = 'view'),
         count(*) filter (where e.kind = 'download')
  from public.events e
  where e.artwork_id is not null
    and (p_since is null or e.created_at >= p_since)
  group by e.artwork_id;
$$;

-- Views and downloads per UTC day since `p_since` (all time when null); days
-- without events are absent.
create function public.analytics_daily(p_since timestamptz default null)
returns table (day date, views bigint, downloads bigint)
language sql
stable
set search_path = ''
as $$
  select e.day,
         count(*) filter (where e.kind = 'view'),
         count(*) filter (where e.kind = 'download')
  from public.events e
  where p_since is null or e.created_at >= p_since
  group by e.day
  order by e.day;
$$;

revoke all on function public.analytics_artwork_totals(timestamptz) from public, anon;
revoke all on function public.analytics_daily(timestamptz) from public, anon;
grant execute on function public.analytics_artwork_totals(timestamptz) to authenticated;
grant execute on function public.analytics_daily(timestamptz) to authenticated;
