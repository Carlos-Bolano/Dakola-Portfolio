# DAKOLA

Bilingual (EN/ES) portfolio site and private studio. See `docs/implementation-plan.md`.

## Requirements

Node 24, pnpm 10, Docker (for the local Supabase stack).

## Setup

```bash
pnpm install
pnpm exec playwright install chromium
pnpm db:start   # local Supabase (needs Docker)
# Create .env.local from the values printed by `pnpm exec supabase status -o env`:
#   NEXT_PUBLIC_SUPABASE_URL=<API_URL>
#   NEXT_PUBLIC_SUPABASE_ANON_KEY=<ANON_KEY>
#   NEXT_PUBLIC_SITE_URL=http://localhost:3000   # optional; base for hreflang URLs
pnpm dev
```

## Scripts

| Script                                   | Purpose                  |
| ---------------------------------------- | ------------------------ |
| `pnpm dev` / `build` / `start`           | Next.js                  |
| `pnpm lint` / `typecheck` / `format`     | Static checks            |
| `pnpm test`                              | Vitest unit tests        |
| `pnpm test:e2e`                          | Playwright (chromium)    |
| `pnpm db:start` / `db:stop` / `db:reset` | Local Supabase lifecycle |

## Internationalization

next-intl 4 with `localePrefix: "always"`. `src/proxy.ts` (Next.js 16's `middleware`) negotiates `/` from the `NEXT_LOCALE` cookie, then `Accept-Language`, then the default language in `settings`, and rewrites localized pathnames (`/es/colecciones` to `/es/collections`). `/api`, `/studio`, `/dev`, `/_next` and files with an extension skip the proxy. Messages live in `messages/{en,es}.json`; a unit test keeps their keys identical.

`pnpm test:e2e` reads the Supabase URL and anon key from `supabase status`, so it needs the local stack running (`pnpm db:start`) but no `.env.local`.

## Contact form

The form posts to a Server Action (works without JavaScript) that stores the message in `messages` through a server-only service-role client, so the server needs `SUPABASE_SERVICE_ROLE_KEY` (add it to `.env.local` from `supabase status`; never expose it to the browser). `pnpm test:e2e` passes it to the web servers automatically. Email notification is a `LogNotifier` placeholder behind the `MessageNotifier` port in `src/modules/messages`; plug a provider such as Resend in by adding an adapter and wiring it in `src/modules/messages/composition.ts`.

`pnpm test:e2e` also runs axe-core (WCAG 2.1 A/AA) over every public page and fails on serious or critical violations.
