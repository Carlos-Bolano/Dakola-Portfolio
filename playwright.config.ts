import { defineConfig, devices } from "@playwright/test";
import { webServerEnv } from "./e2e/support/local-supabase";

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
      testIgnore: [
        "dev-console.spec.ts",
        "studio-editor.spec.ts",
        "studio-admin.spec.ts",
        "analytics.spec.ts",
      ],
      use: { ...devices["Desktop Chrome"] },
    },
    {
      // Creates and removes artworks, collections, sketches, messages and settings
      // the public site shows, and writes analytics events the studio totals are
      // checked against: runs alone, last.
      name: "studio-editor",
      testMatch: [
        "studio-editor.spec.ts",
        "studio-admin.spec.ts",
        "analytics.spec.ts",
      ],
      dependencies: ["chromium"],
      use: { ...devices["Desktop Chrome"] },
    },
    {
      // Next.js dev-mode validation (instant navigations) only reports in dev.
      name: "dev-console",
      testMatch: "dev-console.spec.ts",
      // Alone and last: it is timing sensitive (cold dev compiles) and must not
      // compete with the other projects for the machine.
      dependencies: ["studio-editor"],
      use: { ...devices["Desktop Chrome"], baseURL: "http://localhost:3100" },
    },
  ],
  webServer: [
    {
      command: "pnpm build && pnpm start",
      url: "http://localhost:3000/en",
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
      // Supabase URL, anon key and (server only) service-role key of the local stack.
      env: { ENABLE_DEV_ROUTES: "true", ...webServerEnv() },
    },
    {
      command: "pnpm exec next dev -p 3100",
      url: "http://localhost:3100/en",
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
      env: webServerEnv(),
    },
  ],
});
