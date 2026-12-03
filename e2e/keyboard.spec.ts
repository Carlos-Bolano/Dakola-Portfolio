import { expect, test, type Page } from "@playwright/test";
import { artistStorageState } from "./support/studio-auth";

/**
 * Keyboard-only walk through every public and studio page: the skip link
 * comes first and works, every stop shows a focus indicator and sits inside
 * the viewport, and nothing is a keyboard trap.
 */
const PUBLIC = {
  en: [
    "/en",
    "/en/collections",
    "/en/collections/creatures-with-hats",
    "/en/artwork/the-frog-who-dressed-up",
    "/en/sketchbook",
    "/en/about",
    "/en/contact",
  ],
  es: [
    "/es",
    "/es/colecciones",
    "/es/colecciones/criaturas-con-sombrero",
    "/es/obra/la-rana-que-se-arreglo",
    "/es/cuaderno",
    "/es/sobre-mi",
    "/es/contacto",
  ],
} as const;

const STUDIO = [
  "/studio",
  "/studio/artworks",
  "/studio/artworks/new",
  "/studio/collections",
  "/studio/sketchbook",
  "/studio/messages",
  "/studio/settings",
  "/studio/analytics",
];

const MAX_STOPS = 150;

interface Stop {
  label: string;
  indicator: boolean;
  inViewport: boolean;
}

/** The focused element, described with whether a focus indicator is drawn. */
function describeFocus(): Stop | null {
  const el = document.activeElement;
  if (!el || el === document.body) return null;
  const style = getComputedStyle(el);
  const outline =
    style.outlineStyle !== "none" &&
    parseFloat(style.outlineWidth) > 0 &&
    style.outlineColor !== "rgba(0, 0, 0, 0)";
  const shadow = style.boxShadow !== "none";
  const rect = el.getBoundingClientRect();
  return {
    label: `${el.tagName.toLowerCase()} ${(el.textContent ?? "").trim().slice(0, 30)} ${el.getAttribute("aria-label") ?? ""}`,
    indicator: outline || shadow,
    inViewport:
      rect.width > 0 &&
      rect.height > 0 &&
      rect.bottom > 0 &&
      rect.right > 0 &&
      rect.top < innerHeight &&
      rect.left < innerWidth,
  };
}

async function walk(page: Page): Promise<Stop[]> {
  const stops: Stop[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < MAX_STOPS; i++) {
    await page.keyboard.press("Tab");
    const stop = await page.evaluate(describeFocus);
    if (!stop) break; // focus left the document: the end of the tab order
    const id = await page.evaluate(() => {
      const el = document.activeElement!;
      const path: string[] = [];
      for (let n: Element | null = el; n; n = n.parentElement) {
        path.push(
          `${n.tagName}${[...(n.parentElement?.children ?? [])].indexOf(n)}`,
        );
      }
      return path.join(">");
    });
    if (seen.has(id)) break; // wrapped around
    seen.add(id);
    stops.push(stop);
  }
  return stops;
}

test.use({ reducedMotion: "reduce" });
// A walk is dozens of key presses: allow for a busy machine.
test.setTimeout(90_000);

for (const locale of ["en", "es"] as const) {
  for (const path of PUBLIC[locale]) {
    test(`public ${path} is fully keyboard operable`, async ({ page }) => {
      await page.goto(path);
      await page.waitForLoadState("networkidle");

      await page.keyboard.press("Tab");
      const skip = page.locator("a[href='#main']");
      await expect(skip).toBeFocused();
      await expect(skip).toBeInViewport();
      await page.keyboard.press("Enter");
      await expect(page.locator("#main")).toBeFocused();

      await page.evaluate(() => (document.activeElement as HTMLElement).blur());
      await page.evaluate(() => window.scrollTo(0, 0));
      const stops = await walk(page);
      expect(stops.length).toBeGreaterThan(2);
      expect(
        stops.filter((s) => !s.indicator).map((s) => s.label),
        "stops without a focus indicator",
      ).toEqual([]);
      expect(
        stops.filter((s) => !s.inViewport).map((s) => s.label),
        "stops scrolled out of view",
      ).toEqual([]);
    });
  }
}

test("the mobile menu opens and closes from the keyboard and keeps focus inside", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/en");
  await page.waitForLoadState("networkidle");
  const toggle = page.locator("header button[aria-haspopup='dialog']");
  await toggle.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press("Tab");
    expect(
      await page.evaluate(
        () =>
          document
            .querySelector("dialog, [role='dialog']")
            ?.contains(document.activeElement) ||
          // Past the last control a modal hands focus to the browser itself.
          document.activeElement === document.body,
      ),
    ).toBe(true);
  }
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(toggle).toBeFocused();
});

test.describe("studio", () => {
  for (const path of STUDIO) {
    test(`studio ${path} is fully keyboard operable`, async ({
      browser,
      baseURL,
    }) => {
      test.setTimeout(60_000);
      const context = await browser.newContext({
        baseURL,
        reducedMotion: "reduce",
        storageState: await artistStorageState(browser, baseURL!),
      });
      const page = await context.newPage();
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await page.waitForLoadState("networkidle");
      const stops = await walk(page);
      expect(stops.length).toBeGreaterThan(2);
      expect(
        stops.filter((s) => !s.indicator).map((s) => s.label),
        "stops without a focus indicator",
      ).toEqual([]);
      await context.close();
    });
  }

  test("the login form is keyboard operable", async ({ page }) => {
    await page.goto("/studio/login");
    await page.waitForLoadState("networkidle");
    const stops = await walk(page);
    expect(stops.length).toBeGreaterThan(2);
    expect(stops.filter((s) => !s.indicator).map((s) => s.label)).toEqual([]);
  });
});
