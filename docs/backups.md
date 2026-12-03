# Backups

Supabase **Free has no point-in-time recovery and no downloadable automatic backups**. This repo makes its own: the GitHub Actions workflow `.github/workflows/backup.yml` runs **every Sunday 04:23 UTC** and on demand (Actions > Backup > **Run workflow**).

## What is backed up

| Item | How | Kept in the artifact as |
|---|---|---|
| Database roles, schema, data (artworks, collections, settings, messages, events, auth users) | `supabase db dump` | `db/roles.sql`, `db/schema.sql`, `db/data.sql` |
| `originals` bucket (the artist's full-size files, the irreplaceable part) | `supabase storage cp -r` | `storage/originals/` |
| `media` bucket (derivatives, regenerable from originals) | optional, see below | `storage/media/` |

The database holds personal data (contact messages). **The repository must be private**: artifacts of a public repository are readable by anyone. The workflow refuses to run on a public repo.

## Set it up (once)

- [ ] Make sure the repo is **private** (GitHub > Settings > General).
- [ ] Supabase > **Connect**: copy the **Session pooler** connection string (GitHub runners have no IPv6, so the direct connection fails) and put the real database password in it. It looks like `postgresql://postgres.<ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres`.
- [ ] Supabase > Account > **Access Tokens**: create a token named `dakola-backup`.
- [ ] GitHub > repo > Settings > **Secrets and variables > Actions > Secrets**, add:
  - `SUPABASE_DB_URL`: the connection string above.
  - `SUPABASE_ACCESS_TOKEN`: the token.
  - `SUPABASE_PROJECT_REF`: the project ref (`abcdxyz`).
- [ ] Optional, to include `media`: same page, **Variables** tab, add `BACKUP_INCLUDE_MEDIA` = `true`.
- [ ] Run the workflow once by hand and open the run: the **Summary** shows the sizes. Do this after the first artwork is uploaded so the storage export is tested for real (the CLI storage export was checked against `--help` only, not against a live project).

Without the secrets the run ends green with a warning ("Backups skipped") and does nothing.

## Limits

- Artifacts are kept **60 days** (`retention-days` in the workflow; GitHub allows up to 90 on this plan). A weekly run keeps about 8 backups.
- Artifacts count against the GitHub **storage quota** (500 MB on the Free plan, shared with other artifacts and packages). If originals grow past a few hundred MB, either lower the retention, or move to a bigger plan, or copy backups to another place by hand.
- A single run is limited to 60 minutes.

## Download a backup

GitHub > repo > **Actions > Backup** > open a run > **Artifacts** > `dakola-backup-<id>` (a zip). Keep a copy somewhere else now and then (external disk, cloud drive): GitHub artifacts expire.

## Restore (fresh project)

Use this after data loss, or to move to a new project. Try the database part on a throwaway project first.

1. Create a new Supabase project (section 1 of [deployment.md](./deployment.md)). Do **not** run `db push` yet and do not seed.
2. Unzip the backup. Get the new project's **Session pooler** URL (`$NEW_DB_URL`).
3. Restore the database in order. `psql` must be installed (or use the Supabase SQL Editor for small dumps):
   ```bash
   psql "$NEW_DB_URL" -f db/roles.sql    # warnings about existing roles are normal
   psql "$NEW_DB_URL" -f db/schema.sql
   psql "$NEW_DB_URL" -f db/data.sql
   ```
   The schema dump contains everything the migrations create (tables, RLS policies, the two storage buckets and their policies, functions). The data dump includes `auth.users`, so the artist keeps the same login and `artist` role. If an error stops the run on an object that already exists, the new project came with defaults you can ignore; fix that statement and continue.
4. Check: Table Editor shows rows; Storage shows buckets `originals` (private) and `media` (public).
5. Re-upload the files (log in with `pnpm exec supabase login`, then link the new project):
   ```bash
   pnpm exec supabase link --project-ref <new-ref>
   pnpm exec supabase storage cp -r --remote --jobs 4 storage/originals/ ss:///originals
   # only if media was exported:
   pnpm exec supabase storage cp -r --remote --jobs 4 storage/media/ ss:///media
   ```
   If `media` was not backed up, republish the artworks from the studio, or ask for a regeneration job: derivatives are rebuilt from `originals`.
6. In Vercel update `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, redeploy, update the GitHub backup secrets, and repeat the first-run checklist in deployment.md.

Notes: analytics session hashes are keyed with the service-role key, so after a restore into a new project the "one view per day" de-duplication restarts (harmless). Paths inside the buckets must be preserved, because the database stores them.
