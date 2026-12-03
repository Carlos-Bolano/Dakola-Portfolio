-- Contact form rate limiting: a keyed hash of the sender IP (HMAC, never the
-- address itself) lets the server count recent messages per sender. Written by
-- the service role only; anon still has no access to `messages`.

alter table public.messages
  add column ip_hash text check (ip_hash is null or char_length(ip_hash) between 1 and 128);

create index messages_ip_hash_created_idx
  on public.messages (ip_hash, created_at desc)
  where ip_hash is not null;
