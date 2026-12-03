# Local artist user

Sign-ups are disabled, so the single artist account is created by hand (locally, `pnpm db:reset` also seeds test accounts, see the end of this file). Write access
(RLS and storage) is granted only to a user whose `app_metadata.role` is `artist`.
`user_metadata` is user-editable and is never used for authorization.

## 1. Start the local stack

```bash
pnpm db:start
```

## 2. Create the user

Open Supabase Studio (<http://127.0.0.1:54323>) > Authentication > Users > Add user >
Create new user. Pick any local email and password and tick "Auto Confirm User".
Never reuse a real password and never commit credentials.

## 3. Mark the user as the artist

In Studio > SQL Editor (or `psql postgresql://postgres:postgres@127.0.0.1:54322/postgres`):

```sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role": "artist"}'::jsonb
where email = '<the email you chose>';
```

## 4. Refresh the session

JWT claims are baked in at sign-in. Sign out and back in (or wait for a token refresh)
so the new `app_metadata.role` appears in the token.

## Notes

- `pnpm db:reset` wipes `auth.users`; repeat steps 2 and 3 afterwards.
- Production: create the user in the hosted dashboard and set `app_metadata` there
  (or with the Admin API using the service role key, server-side only).

## Seeded test accounts (local only)

`supabase/seed.sql` creates two accounts on `pnpm db:reset` (the seed holds bcrypt
hashes only; it never runs against production). These are throwaway local test values,
also used by the Playwright fixtures in `e2e/support/studio-auth.ts`.

| Account | Email | Password | Role |
|---|---|---|---|
| Artist | `artist@dakola.test` | `p62S7QhFBsKB6NL8` | `app_metadata.role = 'artist'` |
| Visitor | `visitor@dakola.test` | `Bm23Z2b9u5yjRE_n` | none (signed-in non-artist, for negative tests) |

With these seeded, steps 2 to 4 above are only needed for a different local account.
