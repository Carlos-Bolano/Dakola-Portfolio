import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { artistStorageState } from "./support/studio-auth";

/**
 * axe-core (WCAG 2.0/2.1 A and AA) over every public page, both languages,
 * desktop and a 390px phone. Fails on serious or critical violations.
 */
const PAGES = {
  en: {
    home: "/en",
    collections: "/en/collections",
    collection: "/en/collections/creatures-with-hats",
    "artwork (full)": "/en/artwork/the-frog-who-dressed-up",
    "artwork (minimal)": "/en/artwork/ghost-in-overalls",
    sketchbook: "/en/sketchbook",
    about: "/en/about",
    contact: "/en/contact",
    "not found": "/en/nothing-lives-here",
  },
  es: {
    home: "/es",
    collections: "/es/colecciones",
    collection: "/es/colecciones/criaturas-con-sombrero",
    "artwork (full)": "/es/obra/la-rana-que-se-arreglo",
    "artwork (minimal)": "/es/obra/fantasma-en-overol",
    sketchbook: "/es/cuaderno",
    about: "/es/sobre-mi",
    contact: "/es/contacto",
    "not found": "/es/aqui-no-vive-nadie",
  },
} as const;

/** A seeded artwork, opened read only by the editor checks. */
const SEED_ARTWORK_ID = "a0000000-0000-4000-8000-000000000014";

const VIEWPORTS = {
  desktop: { width: 1440, height: 900 },
  mobile: { width: 390, height: 844 },
} as const;

// Still, so animations and the room color wash cannot skew contrast checks.
test.use({ reducedMotion: "reduce" });

async function seriousViolations(page: Page) {
  // The paper-grain overlay sits over everything at 4% opacity; axe cannot
  // resolve text color behind it (reports contrast as incomplete), so drop it
  // for the check to get real contrast verdicts.
  await page.addStyleTag({
    content: "body::after { display: none !important; }",
  });
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  return results.violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .map((v) => ({
      id: v.id,
      impact: v.impact,
      help: v.help,
      nodes: v.nodes.map((n) => ({
        target: n.target,
        summary: n.failureSummary,
      })),
    }));
}

for (const [viewportName, viewport] of Object.entries(VIEWPORTS)) {
  test.describe(`axe, ${viewportName}`, () => {
    test.use({ viewport });

    for (const locale of ["en", "es"] as const) {
      for (const [name, path] of Object.entries(PAGES[locale])) {
        test(`${locale} ${name} has no serious or critical violations`, async ({
          page,
        }) => {
          await page.goto(path);
          await page.waitForLoadState("networkidle");
          expect(await seriousViolations(page)).toEqual([]);
        });
      }

      test(`${locale} contact form error state has no serious or critical violations`, async ({
        page,
      }) => {
        await page.goto(PAGES[locale].contact);
        await page.waitForLoadState("networkidle");
        await page.locator("form button[type='submit']").click();
        await expect(page.locator("form [aria-invalid='true']")).toHaveCount(3);
        expect(await seriousViolations(page)).toEqual([]);
      });
    }
  });
}

test.describe("axe, mobile menu", () => {
  test.use({ viewport: VIEWPORTS.mobile });

  for (const locale of ["en", "es"] as const) {
    test(`${locale} open menu has no serious or critical violations`, async ({
      page,
    }) => {
      await page.goto(PAGES[locale].home);
      await page.waitForLoadState("networkidle");
      await page.locator("header button[aria-haspopup='dialog']").click();
      await expect(page.getByRole("dialog")).toBeVisible();
      expect(await seriousViolations(page)).toEqual([]);
    });
  }
});

/** The studio (sign-in and illustrations list), both UI languages. */
for (const [viewportName, viewport] of Object.entries(VIEWPORTS)) {
  test.describe(`axe, studio, ${viewportName}`, () => {
    for (const locale of ["en", "es"] as const) {
      test(`${locale} studio login has no serious or critical violations`, async ({
        browser,
        baseURL,
      }) => {
        const context = await browser.newContext({
          baseURL,
          viewport,
          reducedMotion: "reduce",
        });
        await context.addCookies([
          { name: "STUDIO_LOCALE", value: locale, url: baseURL! + "/studio" },
        ]);
        const page = await context.newPage();
        await page.goto("/studio/login");
        await expect(
          page.getByLabel(locale === "en" ? "Email" : "Correo electrónico"),
        ).toBeVisible();
        await page.waitForLoadState("networkidle");
        expect(await seriousViolations(page)).toEqual([]);
        await context.close();
      });

      test(`${locale} studio illustrations list has no serious or critical violations`, async ({
        browser,
        baseURL,
      }) => {
        const context = await browser.newContext({
          baseURL,
          viewport,
          reducedMotion: "reduce",
          storageState: await artistStorageState(browser, baseURL!),
        });
        await context.addCookies([
          { name: "STUDIO_LOCALE", value: locale, url: baseURL! + "/studio" },
        ]);
        const page = await context.newPage();
        await page.goto("/studio/artworks");
        await expect(page.getByTestId("artwork-row").first()).toBeVisible();
        await page.waitForLoadState("networkidle");
        expect(await seriousViolations(page)).toEqual([]);

        // The inline delete confirmation, opened (nothing is deleted).
        await page
          .getByTestId("artwork-row")
          .first()
          .getByRole("button")
          .last()
          .click();
        await expect(page.getByRole("group").first()).toBeVisible();
        expect(await seriousViolations(page)).toEqual([]);
        await context.close();
      });

      test(`${locale} studio collections, sketchbook, messages and settings have no serious or critical violations`, async ({
        browser,
        baseURL,
      }) => {
        test.setTimeout(90_000); // four pages, cold on the first run
        const context = await browser.newContext({
          baseURL,
          viewport,
          reducedMotion: "reduce",
          storageState: await artistStorageState(browser, baseURL!),
        });
        await context.addCookies([
          { name: "STUDIO_LOCALE", value: locale, url: baseURL! + "/studio" },
        ]);
        const page = await context.newPage();
        const heading = page.getByRole("heading", { level: 1 });
        for (const path of [
          "/studio/collections",
          "/studio/sketchbook",
          "/studio/messages",
          "/studio/settings",
        ]) {
          await page.goto(path);
          await expect(heading).toBeVisible();
          await page.waitForLoadState("networkidle");
          expect(await seriousViolations(page), path).toEqual([]);
        }
        await context.close();
      });

      test(`${locale} studio dashboard and analytics have no serious or critical violations`, async ({
        browser,
        baseURL,
      }) => {
        test.setTimeout(90_000); // four pages, cold on the first run
        const context = await browser.newContext({
          baseURL,
          viewport,
          reducedMotion: "reduce",
          storageState: await artistStorageState(browser, baseURL!),
        });
        await context.addCookies([
          { name: "STUDIO_LOCALE", value: locale, url: baseURL! + "/studio" },
        ]);
        const page = await context.newPage();
        const heading = page.getByRole("heading", { level: 1 });
        for (const path of [
          "/studio",
          "/studio/analytics?range=7",
          "/studio/analytics?range=30",
          "/studio/analytics?range=all",
        ]) {
          await page.goto(path);
          await expect(heading).toBeVisible();
          await page.waitForLoadState("networkidle");
          expect(await seriousViolations(page), path).toEqual([]);
        }
        await context.close();
      });

      test(`${locale} studio artwork editor has no serious or critical violations`, async ({
        browser,
        baseURL,
      }) => {
        test.setTimeout(90_000); // two editor pages and their states, slow under load
        const context = await browser.newContext({
          baseURL,
          viewport,
          reducedMotion: "reduce",
          storageState: await artistStorageState(browser, baseURL!),
        });
        await context.addCookies([
          { name: "STUDIO_LOCALE", value: locale, url: baseURL! + "/studio" },
        ]);
        const page = await context.newPage();
        const tab = (code: "EN" | "ES") =>
          page.getByRole("tab", { name: new RegExp(`^${code}`) });
        const heading = page.getByRole("heading", { level: 1 });

        // A saved artwork (read only): both language tabs.
        await page.goto(`/studio/artworks/${SEED_ARTWORK_ID}`);
        await expect(heading).toBeVisible();
        await page.waitForLoadState("networkidle");
        expect(await seriousViolations(page)).toEqual([]);
        await tab("ES").click();
        await expect(tab("ES")).toHaveAttribute("aria-selected", "true");
        expect(await seriousViolations(page)).toEqual([]);

        // A new artwork with the calm "cannot publish yet" message open
        // (incomplete, so nothing is saved).
        await page.goto("/studio/artworks/new");
        await expect(heading).toBeVisible();
        await page.waitForLoadState("networkidle");
        expect(await seriousViolations(page)).toEqual([]);
        await page
          .getByRole("radio", {
            name: locale === "en" ? "Published" : "Publicada",
          })
          .click();
        await page
          .getByRole("button", {
            name: locale === "en" ? "Save" : "Guardar",
            exact: true,
          })
          .click();
        await expect(page.getByTestId("editor-banner")).toBeVisible();
        expect(await seriousViolations(page)).toEqual([]);
        await context.close();
      });
    }
  });
}
