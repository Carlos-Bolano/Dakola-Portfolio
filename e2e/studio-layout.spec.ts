import { expect, test, type Page } from "@playwright/test";
import {
  deleteCreatedMessages,
  insertUnreadMessage,
} from "./support/messages-admin";
import { artistStorageState } from "./support/studio-auth";

/**
 * Studio screens never scroll sideways on a phone, even with the sidebar's
 * unread-messages badge showing, and the analytics page is not stretched by
 * its screen-reader-only table. Runs in the serial `studio-editor` project
 * because it adds an unread message.
 */
test.describe.configure({ mode: "serial" });

const FROG_ID = "a0000000-0000-4000-8000-000000000014";
const SCREENS = [
  "/studio",
  "/studio/artworks",
  "/studio/artworks/new",
  `/studio/artworks/${FROG_ID}`,
  "/studio/collections",
  "/studio/sketchbook",
  "/studio/messages",
  "/studio/analytics",
  "/studio/settings",
];

test.beforeAll(async () => {
  await insertUnreadMessage("layout");
});

test.afterAll(async () => {
  await deleteCreatedMessages();
});

async function overflow(page: Page) {
  return page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
}

test("no studio screen scrolls sideways at 390px with an unread message", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    baseURL,
    viewport: { width: 390, height: 844 },
    storageState: await artistStorageState(browser, baseURL!),
  });
  try {
    const page = await context.newPage();
    for (const path of SCREENS) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await page.waitForLoadState("networkidle");
      // The badge is really there, so the check covers its hidden text.
      await expect(
        page
          .getByRole("navigation", { name: "Studio sections" })
          .getByRole("link", { name: /^Messages\s*,\s*\d+ unread$/ }),
      ).toBeVisible();
      expect(await overflow(page), path).toBeLessThanOrEqual(0);
    }
  } finally {
    await context.close();
  }
});

test("the analytics page is not stretched by its hidden table", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    baseURL,
    viewport: { width: 1440, height: 900 },
    storageState: await artistStorageState(browser, baseURL!),
  });
  try {
    const page = await context.newPage();
    await page.goto("/studio/analytics?range=30");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.waitForLoadState("networkidle");
    const content = await page.evaluate(() => {
      const main = document.querySelector("main") ?? document.body;
      return {
        page: document.documentElement.scrollHeight,
        main: main.getBoundingClientRect().bottom + window.scrollY,
      };
    });
    // No blank scroll below the content (the table used to add ~590px).
    expect(content.page - content.main).toBeLessThan(120);
  } finally {
    await context.close();
  }
});
