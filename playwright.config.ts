import { execSync } from "node:child_process";
import { defineConfig, devices } from "@playwright/test";

/**
 * Public Supabase settings for the app under test. `.env.local` is never
 * read here: values come from the running local stack (`pnpm db:start`)
 * unless already set in the environment.
 */
function supabaseEnv(): Record<string, string> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (url && anonKey) {
    return {
      NEXT_PUBLIC_SUPABASE_URL: url,
      NEXT_PUBLIC_SUPABASE_ANON_KEY: anonKey,
    };
  }
  const output = execSync("pnpm exec supabase status -o env", {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  });
  const values: Record<string, string> = {};
  for (const line of output.split(/\r?\n/)) {
    const match = /^([A-Z_]+)="?(.*?)"?$/.exec(line);
    if (match?.[1] && match[2] !== undefined) values[match[1]] = match[2];
  }
  if (!values.API_URL || !values.ANON_KEY) {
    throw new Error("Local Supabase is not running: run `pnpm db:start`.");
  }
  return {
    NEXT_PUBLIC_SUPABASE_URL: values.API_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: values.ANON_KEY,
  };
}

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: "list",
  expect: {
    toHaveScreenshot: { maxDiffPixelRatio: 0.01 },
  },
  use: {
    baseURL: "http://localhost:3000",
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      testIgnore: "dev-console.spec.ts",
      use: { ...devices["Desktop Chrome"] },
    },
    {
      // Next.js dev-mode validation (instant navigations) only reports in dev.
      name: "dev-console",
      testMatch: "dev-console.spec.ts",
      use: { ...devices["Desktop Chrome"], baseURL: "http://localhost:3100" },
    },
  ],
  webServer: [
    {
      command: "pnpm build && pnpm start",
      url: "http://localhost:3000/en",
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
      env: { ENABLE_DEV_ROUTES: "true", ...supabaseEnv() },
    },
    {
      command: "pnpm exec next dev -p 3100",
      url: "http://localhost:3100/en",
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
      env: supabaseEnv(),
    },
  ],
});
