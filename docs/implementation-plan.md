# DAKOLA — Implementation Plan

Source of truth for visuals: `Bilingual site and studio design/` (Site, Studio, Design System, Plate).
The prototype is reference only; every component is rebuilt.

## Stack

| Concern | Choice |
|---|---|
| Framework | Next.js (App Router) + TypeScript strict |
| i18n | next-intl, `[locale]` segment (`en`, `es`), localized slugs, hreflang |
| Data / Auth / Files | Supabase (Postgres + RLS, Auth email/password, Storage) |
| Images | Derivatives generated with `sharp` on upload (no paid Supabase transforms) |
| Styling | CSS variables from design tokens + CSS Modules (no utility framework needed for this level of bespoke design) |
| Tests | Vitest (unit/domain), Playwright (e2e + visual), Supabase local for RLS tests |
| Hosting | Vercel + Vercel Cron (daily Supabase keepalive) |

## Architecture

Screaming/hexagonal, organized by domain, not by framework:

```
src/
  app/                    # Next.js routes only (thin)
    [locale]/...          # public site
    studio/...            # private studio (outside locale)
    api/                  # keepalive, downloads, events
  modules/
    artworks/             # domain, use cases, repository port, supabase adapter
    collections/
    sketchbook/
    analytics/
    media/                # upload + derivative pipeline
    settings/
  shared/
    design-system/        # tokens, room theming, hats, primitives
    i18n/                 # messages, locale fallback resolver
```

Rule: `modules/*/domain` never imports Next.js or Supabase.

---

## Phase 0 — Foundations

- Next.js + TS strict, ESLint, Prettier, path aliases.
- Vitest + Playwright configured; CI (GitHub Actions) runs lint, typecheck, tests.
- Supabase CLI with local stack; `.env.example`.
- **Done when**: empty app deploys to Vercel preview; CI green.

## Phase 1 — Design system in code

- Tokens: colors, room colors, sparks, night blue, spacing scale, motion values.
- Room theming: typed map `room → { bg, fg }` with AA contrast verified in a unit test; layout exposes CSS variables; 400ms wash.
- Fonts via `next/font` (Fraunces, DM Sans, IBM Plex Mono, Caveat; latin + latin-ext).
- Paper grain overlay, torn/hand-cut dividers, ink washes.
- Hat SVG set (party, flat cap, witch, bucket, headscarf), `aria-hidden`.
- Primitives: buttons, hand-drawn underline link, specimen-plate caption, artwork placeholder, marginalia, signature mark, form fields, studio controls.
- Motion utilities with `prefers-reduced-motion` respected globally.
- A private `/dev/design-system` route mirroring the Design System sheet for visual comparison.
- **Done when**: the sheet is reproduced side by side with the prototype; Playwright visual snapshots captured.

## Phase 2 — Data layer

- Migrations: `artworks`, `artwork_translations`, `collections`, `collection_translations`, `sketches`, `sketch_translations`, `images` (main/process/detail, sort), `downloads` (phone/desktop/print), `events`, `messages`, `settings` (+ translations for About/intro copy).
- RLS: public reads only `status = published`; all writes require the artist session. RLS covered by tests against local Supabase.
- Storage: private `originals` bucket; public `media` bucket for derivatives and enabled downloads.
- Auth: sign-ups disabled, one artist account.
- Locale fallback resolver (TDD): per-field resolution, borrowed-language flag, "language complete" rule (title + description + story).
- Seed data matching the prototype (collections, ~25 artworks with placeholders).
- **Done when**: domain + repository tests green; seed loads locally.

## Phase 3 — Public shell and i18n

- next-intl routing, `Accept-Language` + remembered preference, EN/ES switch.
- Localized slugs (`/en/artwork/...` ↔ `/es/obra/...`) with hreflang alternates.
- Nav (active underline + tiny hat), mobile menu, footer with signature.
- Fallback note UI with real `lang` attribute on borrowed text.
- **Done when**: navigation works in both languages with seed data; e2e covers language switch and slug mapping.

## Phase 4 — Public pages

In order of importance:

1. Artwork detail (full and minimal variants, conditional sections, previous/next, more little worlds)
2. Collection detail (room color, masonry, hover captions)
3. Home
4. Collections
5. Sketchbook (fixed ±1–2° rotations)
6. About
7. Contact (form)

Each page: desktop + mobile matched against the prototype, static rendering with tag-based revalidation.
- **Done when**: every page passes visual review against the design and Lighthouse a11y ≥ 95.

## Phase 5 — Studio

- Login (no registration), protected layout with night-blue sidebar, UI language preference.
- Illustration management (list, status, EN/ES completion, edit/view/delete).
- Artwork editor: EN/ES tabs, shared-slug toggle, section toggles, draft/published, quick confirmations.
- Media pipeline: browser uploads the original **directly to the private bucket via signed URL** (Vercel functions cap request bodies at ~4.5 MB), then a server job reads it and writes `sharp` derivatives + wallpapers to the public bucket.
- Process/detail images with drag-to-reorder.
- Collection management: CRUD, reorder, cover, publish toggle.
- Settings: profile, email, Instagram, metadata, contact email, default site language.
- Publishing triggers `revalidateTag` so the public site updates immediately.
- **Done when**: the artist can create, translate, publish, edit and delete an artwork end to end (Playwright).

## Phase 6 — Analytics and downloads

- Server-side view counting, de-duplicated per session, no third-party trackers.
- Download endpoint that logs the event and redirects to the public file (never originals).
- Dashboard (totals, recent, top, activity) and Analytics (7/30/all, trend, most viewed/downloaded) with palette-based charts.
- Vercel Cron → `/api/keepalive` daily, protected by `CRON_SECRET`.
- **Done when**: numbers in the studio match recorded events in tests.

## Phase 7 — Polish

- View Transitions (collection → artwork expansion, page-turn previous/next).
- Custom cursor (fine pointers only), scroll reveals, sketchbook motion.
- SEO: metadata per locale, sitemap with alternates, OG images per artwork.
- Accessibility audit (keyboard, focus, alt text required to publish), performance budget (LCP on mobile).

## Phase 8 — Launch

- Production Supabase project, Vercel project, domain, environment secrets.
- Load real artwork and copy (with the artist).
- Backups: scheduled database dump + originals bucket export.

**Status**: preparation done, waiting on the production accounts. Guides: [deployment.md](./deployment.md) (Supabase, Vercel, env vars, cron, first-run checklist, domain, Resend) and [backups.md](./backups.md) (weekly workflow + restore). Still to do with the user: create the Supabase and Vercel projects, run the first-run checklist, load real artwork and copy, wire Resend (needs a domain). Known gap: no studio screen for the About/home intro copy (edit `settings_translations` in the dashboard). The studio Settings save now upserts, so a fresh database needs no manual insert; the public site renders with no settings rows. Responses carry baseline security headers (nosniff, Referrer-Policy, X-Frame-Options DENY, Permissions-Policy; no CSP).

---

## Decisions

| Decision | Outcome |
|---|---|
| Sketchbook | Its own entity (`sketches` + `sketch_translations`): image, caption, ratio, room, tape flag, sort, published, created_at. No detail page, no plate number, no story. Rotation derived deterministically from the id (fixed, never edited). Appears as a virtual card in the Collections list linking to `/sketchbook`. Studio gets a lightweight "Sketchbook" screen (drop image + caption), built from existing studio components. |
| Contact form | Messages stored in a `messages` table and listed in the Studio; an email notification is sent to the contact email. Built hexagonally in `src/modules/messages` (validate, spam screen, rate limit, save, notify). The notifier port is implemented by `LogNotifier` (server log, no PII) until an email provider is chosen; a real provider (e.g. Resend) plugs in by adding one `MessageNotifier` adapter and swapping it in `composition.ts`. Spam: honeypot, minimum fill time (a too-fast send asks to retry; a honeypot hit is silently accepted), and 5 messages per hashed IP per hour (`messages.ip_hash`, HMAC keyed with the service-role key; raw IPs are never stored). Inserts use a server-only service-role client. |
| Domain | Not yet; launch on the Vercel subdomain. |
| Supabase plan | Free + daily Vercel Cron keepalive. |
| Analytics | First-party, server-side counting; no third-party trackers. An anonymous random session id lives in an httpOnly cookie (`dk_sid`, 30 days) and is stored only as `events.session_hash` (HMAC-SHA256 keyed with the service-role key, prefixed `analytics-session:`). One view per (session, artwork, UTC day) and one download per (session, artwork, file kind, UTC day), enforced by partial unique indexes; repeats are ignored. Views are sent by a tiny client component (`ViewBeacon`, `navigator.sendBeacon`) to `POST /api/events` after mount, so the static, cached artwork pages are untouched. Downloads go through `GET /api/downloads/[artworkId]/[kind]`, which logs and 302-redirects to the public `media` file (kinds are only phone, desktop, print: originals are unreachable). Writes go through `public.record_event` (service role only; it re-checks "published", "downloads enabled" and "file enabled"). Bots (simple user-agent check) and the signed-in artist are not counted. Only artwork views are recorded (the `event_kind` enum has no collection view). The studio reads aggregates through `analytics_artwork_totals` and `analytics_daily` (security invoker, so the artist-only RLS on `events` applies). Charts are plain SVG/CSS with a text alternative. |
| Keepalive | `GET /api/keepalive` (Vercel Cron, daily, `vercel.json`) answers 401 unless `Authorization: Bearer ${CRON_SECRET}`; with no `CRON_SECRET` configured nothing is authorized. It runs one cheap read of `settings`. Set `CRON_SECRET` in the Vercel project (Vercel sends it automatically). |
| Polish (Phase 7) | View Transitions: the artwork image carries a shared `<ViewTransition name="artwork-<id>">` on every plate and the artwork hero, so it morphs from the collection or home into the page (Next.js 16.5 enables it with no config; `::view-transition` CSS in `motion.css`). Previous/next use the design's own page turn (24px fade-slide, 450ms, Web Animations on arrival, direction handed over in `sessionStorage`) because the artwork content sits behind a Suspense fallback, so React never gets old and new page in one commit. Custom cursor (`CustomCursor`): coral dot, blurred trail and a star over `[data-art]`, only `(hover: hover) and (pointer: fine)`, no trail under reduced motion, native cursor never hidden. Scroll reveals (`ScrollReveal`, `[data-reveal]`): only below-the-fold items are hidden, only with JS and without reduced motion. SEO: `buildPageMetadata` (canonical, hreflang en/es/x-default, Open Graph, Twitter), `app/sitemap.ts` (published only, both locales, alternates, cached with the pages' tags), `opengraph-image`/`twitter-image` per artwork (derivative on paper in the room color, branded fallback; Satori ships only a sans-serif and the repo has no TTF/OTF of the project fonts, so cards use the bundled font) and a site card. Site origin: `NEXT_PUBLIC_SITE_URL`, else `VERCEL_PROJECT_PRODUCTION_URL`, else `VERCEL_URL`, else `http://localhost:3000`. Performance budget: [performance-budget.md](./performance-budget.md). |
| Backups and CI | CI (`.github/workflows/ci.yml`): lint, typecheck, unit tests and build on every push to `main` and every PR. Backups (`.github/workflows/backup.yml`): weekly + manual GitHub Actions run that dumps roles/schema/data with `supabase db dump` and exports the `originals` bucket (optionally `media`) with `supabase storage cp`, uploaded as a 60-day artifact. Free Supabase has no PITR, so this is the only backup. Needs secrets `SUPABASE_DB_URL` (session pooler), `SUPABASE_ACCESS_TOKEN`, `SUPABASE_PROJECT_REF`; skips with a warning when they are missing or the repo is public (artifacts of public repos are world-readable). See [backups.md](./backups.md). |
