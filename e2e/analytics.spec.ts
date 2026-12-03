import {
  expect,
  request as playwrightRequest,
  test,
  type Browser,
  type BrowserContext,
  type Page,
} from "@playwright/test";
import { rangeStart } from "../src/modules/analytics/domain/range";
import {
  artworkCount,
  downloadsOfKind,
  eventCounts,
  mostViews,
  sessionHashesFor,
  setDownloadPath,
} from "./support/analytics-admin";
import { artistStorageState } from "./support/studio-auth";

/**
 * View and download counting, and the studio numbers built on it. Visitors
 * browse the public site with fresh sessions; the studio dashboard, analytics
 * and illustrations list must then show exactly what is stored in `events`.
 * Runs in the serial `studio-editor` project because it writes events.
 */
test.describe.configure({ mode: "serial" });

const FROG = {
  id: "a0000000-0000-4000-8000-000000000014",
  en: "/en/artwork/the-frog-who-dressed-up",
  es: "/es/obra/la-rana-que-se-arreglo",
};
const GHOST = {
  id: "a0000000-0000-4000-8000-000000000015",
  en: "/en/artwork/ghost-in-overalls",
};
const UNKNOWN_ID = "a0000000-0000-4000-8000-0000000000ff";

async function visit(page: Page, path: string) {
  const [beacon] = await Promise.all([
    page.waitForResponse(
      (r) => r.url().endsWith("/api/events") && r.request().method() === "POST",
    ),
    page.goto(path),
  ]);
  expect(beacon.status()).toBe(204);
}

function number(text: string | null): number {
  return Number((text ?? "").replace(/[^0-9]/g, ""));
}

async function newVisitor(browser: Browser, baseURL: string) {
  return browser.newContext({ baseURL });
}

test("a page view is counted once per session and artwork, however often it is opened", async ({
  browser,
  baseURL,
}) => {
  const frogBefore = await eventCounts({ artworkId: FROG.id });
  const ghostBefore = await eventCounts({ artworkId: GHOST.id });

  const context = await newVisitor(browser, baseURL!);
  const page = await context.newPage();

  await visit(page, FROG.en);
  await expect
    .poll(async () => (await eventCounts({ artworkId: FROG.id })).views)
    .toBe(frogBefore.views + 1);

  // Reload, and the same artwork in the other language: the same session, the same day.
  await page.reload();
  await page.waitForResponse(
    (r) => r.url().endsWith("/api/events") && r.request().method() === "POST",
  );
  await visit(page, FROG.es);
  await visit(page, FROG.en);
  expect((await eventCounts({ artworkId: FROG.id })).views).toBe(
    frogBefore.views + 1,
  );

  // Another artwork is its own view.
  await visit(page, GHOST.en);
  await expect
    .poll(async () => (await eventCounts({ artworkId: GHOST.id })).views)
    .toBe(ghostBefore.views + 1);

  // The cookie is httpOnly and random; only a keyed hash of it is stored.
  const cookie = (await context.cookies()).find((c) => c.name === "dk_sid");
  expect(cookie?.httpOnly).toBe(true);
  expect(cookie?.value).toMatch(/^[0-9a-f-]{36}$/);
  const hashes = await sessionHashesFor(FROG.id);
  expect(hashes.some((h) => h.includes(cookie!.value))).toBe(false);
  expect(hashes.every((h) => /^[0-9a-f]{64}$/.test(h))).toBe(true);
  await context.close();

  // A different session counts again.
  const other = await newVisitor(browser, baseURL!);
  await visit(await other.newPage(), FROG.en);
  await expect
    .poll(async () => (await eventCounts({ artworkId: FROG.id })).views)
    .toBe(frogBefore.views + 2);
  await other.close();
});

test("the public page links downloads to the logging endpoint", async ({
  page,
}) => {
  await page.goto(FROG.en);
  const links = page.getByRole("link", { name: /wallpaper|Printable/ });
  await expect(links).toHaveCount(3);
  for (const [i, kind] of ["phone", "desktop", "print"].entries()) {
    await expect(links.nth(i)).toHaveAttribute(
      "href",
      `/api/downloads/${FROG.id}/${kind}`,
    );
  }
});

test("a download is logged once per session and file, then redirects to the public file", async ({
  browser,
  baseURL,
}) => {
  const context = await newVisitor(browser, baseURL!);
  const get = (path: string) => context.request.get(path, { maxRedirects: 0 });
  const phoneBefore = await downloadsOfKind(FROG.id, "phone");
  const desktopBefore = await downloadsOfKind(FROG.id, "desktop");

  const first = await get(`/api/downloads/${FROG.id}/phone`);
  expect(first.status()).toBe(302);
  const location = first.headers()["location"] ?? "";
  expect(location).toMatch(
    /\/storage\/v1\/object\/public\/media\/downloads\/the-frog-who-dressed-up-phone\.png$/,
  );
  expect(location).not.toContain("originals");
  expect(first.headers()["cache-control"]).toContain("no-store");

  // The same file again: still served, not counted again.
  expect((await get(`/api/downloads/${FROG.id}/phone`)).status()).toBe(302);
  expect(await downloadsOfKind(FROG.id, "phone")).toBe(phoneBefore + 1);

  // Another file is its own download.
  expect((await get(`/api/downloads/${FROG.id}/desktop`)).status()).toBe(302);
  expect(await downloadsOfKind(FROG.id, "desktop")).toBe(desktopBefore + 1);
  expect(await downloadsOfKind(FROG.id, "phone")).toBe(phoneBefore + 1);

  // Nothing else can be fetched through it: no file, no such kind, no such artwork, never the original.
  const before = await eventCounts();
  for (const path of [
    `/api/downloads/${GHOST.id}/phone`,
    `/api/downloads/${FROG.id}/original`,
    `/api/downloads/${FROG.id}/originals`,
    `/api/downloads/${FROG.id}/..%2Foriginals`,
    `/api/downloads/${UNKNOWN_ID}/phone`,
    `/api/downloads/not-a-uuid/phone`,
  ]) {
    expect((await get(path)).status(), path).toBe(404);
  }
  expect(await eventCounts()).toEqual(before);
  await context.close();
});

test("a download whose file is missing from storage is a 404 and is not counted", async ({
  browser,
  baseURL,
}) => {
  const context = await newVisitor(browser, baseURL!);
  const before = await downloadsOfKind(FROG.id, "print");
  const original = await setDownloadPath(
    FROG.id,
    "print",
    "downloads/does-not-exist.pdf",
  );
  try {
    const response = await context.request.get(
      `/api/downloads/${FROG.id}/print`,
      { maxRedirects: 0 },
    );
    expect(response.status()).toBe(404);
    expect(response.headers()["content-type"] ?? "").not.toContain("json");
    expect(await downloadsOfKind(FROG.id, "print")).toBe(before);
  } finally {
    await setDownloadPath(FROG.id, "print", original);
    await context.close();
  }
});

test("bots and invalid requests are not counted", async ({ baseURL }) => {
  const before = await eventCounts();
  const bot = await playwrightRequest.newContext({
    baseURL,
    extraHTTPHeaders: { "user-agent": "Googlebot/2.1" },
  });
  expect(
    (
      await bot.post("/api/events", {
        data: { artworkId: FROG.id },
      })
    ).status(),
  ).toBe(204);
  expect(
    (
      await bot.get(`/api/downloads/${FROG.id}/print`, { maxRedirects: 0 })
    ).status(),
  ).toBe(302);
  await bot.dispose();

  const visitor = await playwrightRequest.newContext({
    baseURL,
    extraHTTPHeaders: {
      "user-agent": "Mozilla/5.0 (X11; Linux x86_64) Chrome/130.0",
    },
  });
  expect((await visitor.post("/api/events", { data: "{ nope" })).status()).toBe(
    400,
  );
  expect(
    (await visitor.post("/api/events", { data: { artworkId: "x" } })).status(),
  ).toBe(400);
  // A real artwork id that is not published (the seeded draft) is accepted but never stored.
  expect(
    (
      await visitor.post("/api/events", {
        data: { artworkId: "a0000000-0000-4000-8000-000000000026" },
      })
    ).status(),
  ).toBe(204);
  expect(
    (
      await visitor.post("/api/events", { data: { artworkId: UNKNOWN_ID } })
    ).status(),
  ).toBe(204);
  expect((await visitor.get("/api/events")).status()).toBe(405);
  await visitor.dispose();

  expect(await eventCounts()).toEqual(before);
});

async function artistContext(
  browser: Browser,
  baseURL: string,
  locale: "en" | "es" = "en",
): Promise<BrowserContext> {
  const context = await browser.newContext({
    baseURL,
    storageState: await artistStorageState(browser, baseURL),
  });
  await context.addCookies([
    { name: "STUDIO_LOCALE", value: locale, url: baseURL + "/studio" },
  ]);
  return context;
}

test("the signed-in artist's own visits and downloads are not counted", async ({
  browser,
  baseURL,
}) => {
  const before = await eventCounts();
  const context = await artistContext(browser, baseURL!);
  await visit(await context.newPage(), FROG.en);
  expect(
    (
      await context.request.get(`/api/downloads/${FROG.id}/print`, {
        maxRedirects: 0,
      })
    ).status(),
  ).toBe(302);
  expect(await eventCounts()).toEqual(before);
  await context.close();
});

test("the dashboard shows the stored totals", async ({ browser, baseURL }) => {
  const context = await artistContext(browser, baseURL!);
  const page = await context.newPage();

  // Other tests may write events at the same time, so retry until the stored
  // numbers did not move while the page was read.
  await expect(async () => {
    const before = { ...(await eventCounts()), artworks: await artworkCount() };
    await page.goto("/studio");
    await expect(page.getByTestId("stat-views")).toBeVisible();
    const shown = {
      views: number(await page.getByTestId("stat-views").textContent()),
      downloads: number(await page.getByTestId("stat-downloads").textContent()),
      artworks: number(
        await page.getByTestId("stat-illustrations").textContent(),
      ),
    };
    const after = { ...(await eventCounts()), artworks: await artworkCount() };
    expect(after).toEqual(before);
    expect(shown).toEqual(after);
  }).toPass({ timeout: 30_000 });

  await expect(page.getByTestId("stat-views")).not.toHaveText("0");

  // The top work is the most viewed artwork, with its real numbers.
  const top = page.getByTestId("dashboard-top").getByRole("listitem").first();
  await expect(top).toContainText(`${await mostViews()} views`);
  await expect(
    page.getByTestId("dashboard-recent").getByRole("link"),
  ).toHaveCount(4);
  await expect(
    page.getByTestId("dashboard-activity").getByRole("listitem").first(),
  ).toBeVisible();
  await context.close();
});

test("analytics matches the stored events for 7 days, 30 days and all time", async ({
  browser,
  baseURL,
}) => {
  const context = await artistContext(browser, baseURL!);
  const page = await context.newPage();
  const now = () => new Date();

  for (const range of ["7", "30", "all"] as const) {
    await expect(async () => {
      const since =
        range === "all" ? undefined : (rangeStart(range, now()) ?? undefined);
      const before = await eventCounts({ since });
      await page.goto(`/studio/analytics?range=${range}`);
      await expect(page.getByTestId("stat-views")).toBeVisible();
      const shown = {
        views: number(await page.getByTestId("stat-views").textContent()),
        downloads: number(
          await page.getByTestId("stat-downloads").textContent(),
        ),
      };
      const after = await eventCounts({ since });
      expect(after).toEqual(before);
      expect(shown).toEqual(after);

      // The chart's text alternative carries the same total.
      const rows = page.getByTestId("trend-chart").getByRole("row");
      const tableViews = await rows.evaluateAll((trs) =>
        trs.slice(1).reduce((sum, tr) => {
          const cell = tr.querySelector("td");
          return (
            sum + Number((cell?.textContent ?? "0").replace(/[^0-9]/g, ""))
          );
        }, 0),
      );
      expect(tableViews).toBe(shown.views);
    }, `range ${range}`).toPass({ timeout: 30_000 });
  }

  // The switch marks the current range and keeps working with the keyboard.
  await page.goto("/studio/analytics");
  const switchNav = page.getByRole("navigation", { name: "Time range" });
  await expect(
    switchNav.getByRole("link", { name: "30 days" }),
  ).toHaveAttribute("aria-current", "true");
  await switchNav.getByRole("link", { name: "7 days" }).click();
  await expect(page).toHaveURL(/range=7$/);
  await expect(switchNav.getByRole("link", { name: "7 days" })).toHaveAttribute(
    "aria-current",
    "true",
  );
  await expect(
    switchNav.getByRole("link", { name: "30 days" }),
  ).not.toHaveAttribute("aria-current");

  // Unknown ranges fall back to 30 days.
  await page.goto("/studio/analytics?range=bogus");
  await expect(
    switchNav.getByRole("link", { name: "30 days" }),
  ).toHaveAttribute("aria-current", "true");

  // Charts describe themselves.
  await page.goto("/studio/analytics?range=all");
  await expect(
    page.getByRole("img", { name: /views over this period/ }),
  ).toBeVisible();
  const mostViewed = page.getByTestId("bars-most-viewed").getByRole("listitem");
  await expect(mostViewed.first()).toContainText("The Frog Who Dressed Up");
  await context.close();
});

test("the illustrations list shows each artwork's own views and downloads", async ({
  browser,
  baseURL,
}) => {
  const context = await artistContext(browser, baseURL!);
  const page = await context.newPage();
  for (const artwork of [
    { id: FROG.id, plate: "Nº 014" },
    { id: GHOST.id, plate: "Nº 015" },
  ]) {
    await expect(async () => {
      const before = await eventCounts({ artworkId: artwork.id });
      await page.goto("/studio/artworks");
      const row = page
        .getByTestId("artwork-row")
        .filter({ hasText: artwork.plate });
      const shown = {
        views: number(await row.getByTestId("artwork-views").textContent()),
        downloads: number(
          await row.getByTestId("artwork-downloads").textContent(),
        ),
      };
      const after = await eventCounts({ artworkId: artwork.id });
      expect(after).toEqual(before);
      expect(shown).toEqual(after);
    }, artwork.plate).toPass({ timeout: 30_000 });
  }
  // A draft has none.
  const draft = page.getByTestId("artwork-row").filter({ hasText: "Nº 026" });
  await expect(draft.getByTestId("artwork-views")).toHaveText("0");
  await context.close();
});

test("the studio numbers read in Spanish too", async ({ browser, baseURL }) => {
  const context = await artistContext(browser, baseURL!, "es");
  const page = await context.newPage();
  await page.goto("/studio/analytics?range=all");
  await expect(
    page.getByRole("heading", { level: 1, name: "Quién ha pasado por aquí" }),
  ).toBeVisible();
  await expect(
    page
      .getByRole("navigation", { name: "Periodo" })
      .getByRole("link", { name: "Todo" }),
  ).toHaveAttribute("aria-current", "true");
  await expect(page.getByTestId("bars-most-viewed")).toContainText(
    "La rana que se arregló",
  );
  await page.goto("/studio");
  await expect(
    page.getByRole("heading", { level: 1, name: "Buenos días, Dakola" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 2, name: "Lo más visto" }),
  ).toBeVisible();
  await context.close();
});
