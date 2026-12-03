import type { Browser, BrowserContext, Page } from "@playwright/test";

/**
 * Local test accounts seeded by supabase/seed.sql (see docs/local-artist-user.md).
 * Throwaway values for the local stack only; they never exist in production.
 */
export const ARTIST = {
  email: "artist@dakola.test",
  password: "p62S7QhFBsKB6NL8",
} as const;

export const VISITOR = {
  email: "visitor@dakola.test",
  password: "Bm23Z2b9u5yjRE_n",
} as const;

export async function signInThroughForm(
  page: Page,
  account: { email: string; password: string },
): Promise<void> {
  await page.goto("/studio/login");
  await page.getByLabel("Email").fill(account.email);
  await page.getByLabel("Password").fill(account.password);
  await page.getByRole("button", { name: "Sign in" }).click();
}

type StorageState = Awaited<ReturnType<BrowserContext["storageState"]>>;
let artistState: Promise<StorageState> | undefined;

/**
 * One artist sign-in per worker, reused by every test that only needs a signed-in
 * artist (the sign-in endpoint is rate limited: 30 per 5 minutes).
 */
export function artistStorageState(
  browser: Browser,
  baseURL: string,
): Promise<StorageState> {
  artistState ??= (async () => {
    const context = await browser.newContext({ baseURL });
    try {
      const page = await context.newPage();
      await signInThroughForm(page, ARTIST);
      await page.waitForURL(/\/studio$/);
      return await context.storageState();
    } finally {
      await context.close();
    }
  })();
  return artistState;
}
