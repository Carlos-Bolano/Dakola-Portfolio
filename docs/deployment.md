# Deployment guide

Launch DAKOLA on Supabase (Free) + Vercel (Hobby). Do the parts in order. Tick the boxes as you go.

You need accounts on [supabase.com](https://supabase.com), [vercel.com](https://vercel.com) and GitHub (the repo must already be pushed).

> Commands run from the repo root in a terminal. `pnpm exec supabase` is the Supabase CLI already installed by `pnpm install`.

## 1. Supabase project

- [ ] **New project** (Free plan). Pick a region close to most visitors (for Latin America and Spain, `East US (N. Virginia)` or `West EU (Ireland)`). Save the **database password** in a password manager.
- [ ] Note the **project ref** (the `abcdxyz` part of `https://abcdxyz.supabase.co`).
- [ ] Log in and link:
  ```bash
  pnpm exec supabase login
  pnpm exec supabase link --project-ref <project-ref>
  ```
- [ ] Preview, then apply the migrations:
  ```bash
  pnpm exec supabase db push --dry-run
  pnpm exec supabase db push
  ```
  `db push` applies only `supabase/migrations/*`. It does **not** run `seed.sql` (that needs `--include-seed`; never use it).
- [ ] Check in the dashboard (Storage): buckets `originals` (private) and `media` (public) exist. They are created by `20261202231236_storage.sql`, together with the artist-only write policies. Table Editor shows RLS enabled on every table (from `20261202231233_rls.sql`).

**Never run `seed.sql` in production.** It holds demo artworks and two test accounts with known passwords (`artist@dakola.test`, `visitor@dakola.test`).

### Auth settings (dashboard: Authentication)

- [ ] Sign In / Providers > Email: **turn off "Allow new users to sign up"**. The studio only needs email + password login for one person.
- [ ] URL Configuration: **Site URL** = your public URL (the `*.vercel.app` one for now). Add the same URL to **Redirect URLs**.
- [ ] Authentication > Users > **Add user > Create new user**: the artist's email and a strong password, tick **Auto Confirm User**.
- [ ] Give that user the artist role. Dashboard > SQL Editor:
  ```sql
  update auth.users
  set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role": "artist"}'::jsonb
  where email = '<artist email>';
  ```
  The code checks exactly this: `app_metadata.role = 'artist'` (`src/modules/studio/server/auth.ts` and `private.is_artist()` in the database). `user_metadata` is never used. The artist must sign out and in again after the role is set.

### Initial site content

A fresh production database has no `settings` rows (they only come from `seed.sql`). The public site still renders (empty footer, About and contact texts), and the **first save** of studio > Settings creates the rows. So:

- [ ] After the first deploy and login, open studio > **Settings**, fill in the name, Instagram, default language, and per language the tagline, site title, site description and contact email, then **Save**.

Optional fallback if you prefer SQL (SQL Editor):

```sql
insert into public.settings (id, artist_name, default_locale)
values (true, 'DAKOLA', 'en')
on conflict (id) do nothing;

insert into public.settings_translations (locale, contact_email) values
  ('en', '<contact email>'),
  ('es', '<contact email>')
on conflict (locale) do nothing;
```

- [ ] Copy the keys: Project Settings > **API Keys** (legacy `anon` and `service_role` keys) and **Data API** (the project URL). You need them in section 2.

## 2. Vercel project

- [ ] Vercel > **Add New > Project** > import the GitHub repo.
- [ ] Framework preset: **Next.js** (auto). Leave Build Command, Output Directory and Install Command at their defaults (`pnpm` is detected from `pnpm-lock.yaml`). Node version: 24.x (Project Settings > General).
- [ ] Add the environment variables below **before the first deploy** (the build needs the two Supabase `NEXT_PUBLIC_` values).
- [ ] Deploy.

### Environment variables

| Variable | Purpose | Where to get it | Environments | Kind |
|---|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase API address | Supabase > Project Settings > Data API (Project URL) | Production, Preview | public |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public key, RLS-limited | Supabase > API Keys > `anon` | Production, Preview | public |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only key (contact form inserts, analytics, IP/session hashing) | Supabase > API Keys > `service_role` | Production (Preview only if you want to test the contact form there) | **secret**, never `NEXT_PUBLIC_` |
| `CRON_SECRET` | Protects `/api/keepalive`; Vercel Cron sends it automatically | Make one: `openssl rand -hex 32` | Production | **secret** |
| `NEXT_PUBLIC_SITE_URL` | Public origin for canonical links, hreflang, sitemap, robots, OG images | Your URL, e.g. `https://dakola.vercel.app` (later the domain) | Production | public |
| `ENABLE_DEV_ROUTES` | Opens `/dev/design-system` in production | Leave **unset** | none | - |
| `RESEND_API_KEY` | Email notifications (not wired yet, see section 6) | Resend dashboard | Production | **secret** |

Notes:

- `NEXT_PUBLIC_*` values are baked in at **build** time: after changing one, redeploy.
- The service-role key bypasses all security rules. Never put it in a `NEXT_PUBLIC_` variable, in the repo or in chat.
- Without `NEXT_PUBLIC_SITE_URL` the app falls back to Vercel's own URLs (`VERCEL_PROJECT_PRODUCTION_URL`, then `VERCEL_URL`), so it works but set it anyway. Keep "Automatically expose System Environment Variables" on (default).
- `CRON_SECRET` unset means the keepalive answers 401 to everyone (safe, but it then keeps nothing alive).
- Upload size is not a problem: originals go straight from the browser to Supabase through a signed URL, never through a Vercel function.

## 3. Keepalive cron

`vercel.json` runs `GET /api/keepalive` once a day (`17 6 * * *`, 06:17 UTC). Hobby allows crons that run at most once per day, so this is valid. It stops the free Supabase project from pausing after a week of inactivity.

- [ ] After the first production deploy: Vercel > Project > **Settings > Cron Jobs** shows `/api/keepalive`. Press **Run** to trigger it now.
- [ ] Vercel > **Logs**, filter path `/api/keepalive`: expect status **200**. 401 means `CRON_SECRET` is missing (add it, redeploy). 500 means the database is unreachable (check the Supabase keys).

Crons only run on the **production** deployment.

## 4. First-run checklist

On the live URL, after the deploy:

- [ ] `/studio` redirects to the login; sign in as the artist. A non-artist account must not get in.
- [ ] Upload **one real artwork** end to end: create, add EN and ES text, upload the image, alt text, publish.
- [ ] Public site in EN and ES (`/en`, `/es`): the artwork appears, its page loads, downloads work if enabled.
- [ ] `/sitemap.xml` lists the artwork in both languages with the right domain; `/robots.txt` blocks `/studio`, `/api`, `/dev` and points to the sitemap.
- [ ] Share an artwork link in a chat app (or an OG debugger) and check the card image and title.
- [ ] Settings are saved (see above).
- [ ] Send a message through the contact form; it appears in studio **Messages**.
- [ ] Open an artwork in a private window, then check the studio **Analytics**: one view counted (the signed-in artist is never counted, so use a private window).
- [ ] Run the cron (section 3) and confirm 200.
- [ ] Run the backup workflow once by hand ([backups.md](./backups.md)).

## 5. Adding a domain later

- [ ] Vercel > Project > **Settings > Domains** > add the domain and set the DNS records Vercel shows.
- [ ] Update `NEXT_PUBLIC_SITE_URL` to `https://<domain>` (Production) and **redeploy** (it is baked in at build time).
- [ ] Supabase > Authentication > URL Configuration: change **Site URL** and add the domain to Redirect URLs.
- [ ] Re-check `/sitemap.xml`, `/robots.txt` and an OG card.

## 6. Email notifications (pending, to do with the user)

Contact messages are stored and shown in Messages, but no email is sent yet: `LogNotifier` only writes a log line.

1. Create a [Resend](https://resend.com) account and verify the sending domain (needs the domain from section 5).
2. Add `RESEND_API_KEY` in Vercel (Production).
3. Add a `MessageNotifier` adapter in `src/modules/messages/infrastructure/` (port: `src/modules/messages/domain/message-notifier.ts`).
4. Swap `createLogNotifier()` for it in `src/modules/messages/composition.ts`.

## 7. Real artwork and copy, with the artist

- **Artworks, collections, sketchbook**: the studio (`/studio`).
- **Settings screen**: artist name, Instagram, default language, and per language the tagline, site title, site description and contact email.
- **About page and home intro** texts (headline, about the artist, approach, obsessions, "available for", home intro) have **no studio screen yet**. They live in the `settings_translations` table. Edit them in Supabase > Table Editor > `settings_translations` (one row per language; `about_obsessions` is a text list) or with an `update public.settings_translations set about_artist = '...' where locale = 'en';`. Public pages refresh when the `settings` cache tag is revalidated; saving the studio Settings screen does that, otherwise the page cache expires within a few hours (or redeploy).
- Texts left blank in one language fall back to the other one.
