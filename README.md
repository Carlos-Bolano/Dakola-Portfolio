# DAKOLA

Bilingual (EN/ES) portfolio site and private studio. See `docs/implementation-plan.md`.

## Requirements

Node 24, pnpm 10, Docker (for the local Supabase stack).

## Setup

```bash
pnpm install
pnpm exec playwright install chromium
cp .env.example .env.local
pnpm db:start   # local Supabase (needs Docker)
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
