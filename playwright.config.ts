import { defineConfig, devices } from "@playwright/test";
import {
  provisionFrogDownloads,
  webServerEnv,
} from "./e2e/support/local-supabase";

provisionFrogDownloads();

// E2E_PORT lets the suite run beside another server on 3000.
const PORT = process.env.E2E_PORT ?? "3000";
const BASE_URL = `http://localhost:${PORT}`;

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
    baseURL: BASE_URL,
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
        "studio-layout.spec.ts",
        "performance.spec.ts",
      ],
      use: { ...devices["Desktop Chrome"] },
    },
    {
      // Throttled LCP/CLS budget: alone, so parallel tests cannot skew timing.
      name: "performance",
      testMatch: "performance.spec.ts",
      dependencies: ["chromium", "studio-editor"],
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
        "studio-layout.spec.ts",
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
      dependencies: ["studio-editor", "performance"],
      use: { ...devices["Desktop Chrome"], baseURL: "http://localhost:3100" },
    },
  ],
  webServer: [
    {
      command: `pnpm build && pnpm start -p ${PORT}`,
      url: `${BASE_URL}/en`,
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
