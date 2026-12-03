import { expect, test } from "@playwright/test";
import { ARTIST, signInThroughForm } from "./support/studio-auth";

/**
 * Runs against `next dev`, where Next.js validates instant navigations and
 * reports problems (e.g. URL data read outside Suspense) as console errors.
 */
const FROG = {
  en: "/en/artwork/the-frog-who-dressed-up",
  es: "/es/obra/la-rana-que-se-arreglo",
};
const HATS = {
  en: "/en/collections/creatures-with-hats",
  es: "/es/colecciones/criaturas-con-sombrero",
};

test.setTimeout(120_000);
// One worker, in order: `next dev` compiles routes on demand, and parallel
// tests starve it until navigations and sign-ins outlast their timeouts.
test.describe.configure({ mode: "default" });

test("client navigation across public routes logs no console errors", async ({
  page,
}) => {
  const problems: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(message.text());
  });
  page.on("pageerror", (error) => problems.push(error.message));

  const push = async (path: string) => {
    await page.evaluate(
      (to) =>
        (
          window as unknown as { next: { router: { push(p: string): void } } }
        ).next.router.push(to),
      path,
    );
    await expect(page).toHaveURL(new RegExp(`${path}$`), {
      timeout: 30_000,
    });
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  };

  await page.goto("/en");
  await page.waitForLoadState("networkidle"); // wait for hydration
  for (const path of [
    "/en/collections",
    HATS.en,
    FROG.en,
    "/en/sketchbook",
    "/en/about",
    "/en/contact",
    "/es/contacto",
    "/es/cuaderno",
    "/es/sobre-mi",
    "/es/colecciones",
    "/es",
    HATS.es,
    FROG.es,
    "/en",
  ]) {
    await push(path);
  }

  // The contact form's Server Action, reached by client navigation (invalid
  // submit, so nothing is stored).
  await push("/en/contact");
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByText("Please tell me your name.")).toBeVisible();
  await expect(page.getByLabel("Name")).toBeFocused();

  // The language switch itself, on an artwork page, in both directions.
  await push(FROG.en);
  // Let the dev server finish this route's requests, or the click can land
  // on a navigation that is still settling and be dropped.
  await page.waitForLoadState("networkidle");
  await page
    .locator("header")
    .getByRole("link", { name: "ES", exact: true })
    .click();
  await expect(page).toHaveURL(new RegExp(`${FROG.es}$`), { timeout: 30_000 });
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page
    .locator("header")
    .getByRole("link", { name: "EN", exact: true })
    .click();
  await expect(page).toHaveURL(new RegExp(`${FROG.en}$`));
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  // Nav links and an unknown slug.
  await page
    .locator("header nav")
    .getByRole("link", { name: "Collections", exact: true })
    .click();
  await expect(page).toHaveURL(/\/en\/collections$/);
  await push("/en/artwork/does-not-exist");
  await expect(
    page.getByRole("heading", { name: "Nobody lives here." }),
  ).toBeVisible();

  expect(problems).toEqual([]);
});

test("the studio logs no console errors when navigating signed in", async ({
  browser,
  baseURL,
}) => {
  // Its own sign-in: this test signs out, which must not end a shared session.
  const context = await browser.newContext({ baseURL });
  const page = await context.newPage();
  const problems: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(message.text());
  });
  page.on("pageerror", (error) => problems.push(error.message));

  await signInThroughForm(page, ARTIST);
  // The first request compiles the studio in dev mode.
  await expect(page).toHaveURL(/\/studio$/, { timeout: 30_000 });
  await page.waitForLoadState("networkidle"); // wait for hydration
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  const nav = page.getByRole("navigation", { name: "Studio sections" });
  for (const [name, path] of [
    ["Illustrations", "/studio/artworks"],
    ["Collections", "/studio/collections"],
    ["Sketchbook", "/studio/sketchbook"],
    ["Messages", "/studio/messages"],
    ["Analytics", "/studio/analytics"],
    ["Settings", "/studio/settings"],
    ["Dashboard", "/studio"],
    ["Illustrations", "/studio/artworks"],
  ] as const) {
    // The Messages link may carry an unread badge after its label.
    await nav
      .getByRole("link", {
        name: new RegExp("^" + name + "[^A-Za-z]|^" + name + "$"),
      })
      .click();
    await expect(page).toHaveURL(new RegExp(path + "$"), { timeout: 30_000 });
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }

  // The analytics range switch, by client navigation.
  await nav.getByRole("link", { name: "Analytics", exact: true }).click();
  await expect(page).toHaveURL(/\/studio\/analytics$/, { timeout: 30_000 });
  for (const [name, range] of [
    ["7 days", "7"],
    ["All time", "all"],
    ["30 days", "30"],
  ] as const) {
    await page
      .getByRole("navigation", { name: "Time range" })
      .getByRole("link", { name })
      .click();
    await expect(page).toHaveURL(new RegExp(`range=${range}$`), {
      timeout: 30_000,
    });
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }
  await nav.getByRole("link", { name: "Illustrations", exact: true }).click();
  await expect(page).toHaveURL(/\/studio\/artworks$/, { timeout: 30_000 });

  await page.getByRole("link", { name: "+ Add new artwork" }).click();
  await expect(page).toHaveURL(/\/studio\/artworks\/new$/, { timeout: 30_000 });
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  // The editor, by client navigation: type, switch language tabs, flip a
  // toggle, then open a saved artwork from the list (nothing is saved).
  await page.waitForLoadState("networkidle");
  await page
    .getByLabel("Title · EN", { exact: true })
    .fill("Dev console check");
  await expect(page.getByLabel("Slug · EN", { exact: true })).toHaveValue(
    "dev-console-check",
  );
  await page.getByRole("tab", { name: /^ES/ }).click();
  await page.getByLabel("Title · ES", { exact: true }).fill("Revisión");
  await page.getByLabel("Use the same slug for both languages").uncheck();
  await page.getByRole("switch", { name: "Show process" }).uncheck();
  await page.getByRole("radio", { name: "Published" }).click();
  await nav.getByRole("link", { name: "Illustrations", exact: true }).click();
  await expect(page).toHaveURL(/\/studio\/artworks$/, { timeout: 30_000 });
  await page
    .getByTestId("artwork-row")
    .filter({ hasText: "The Frog Who Dressed Up" })
    .getByRole("link", { name: /^Edit/ })
    .click();
  await expect(page).toHaveURL(/\/studio\/artworks\/[0-9a-f-]{36}$/, {
    timeout: 30_000,
  });
  await expect(
    page.getByRole("heading", { level: 1, name: "The Frog Who Dressed Up" }),
  ).toBeVisible();
  await page.getByRole("tab", { name: /^ES/ }).click();
  // (The page left behind by client navigation stays mounted but hidden.)
  await expect(
    page.getByLabel("Title · ES", { exact: true }).filter({ visible: true }),
  ).toHaveValue("La rana que se arregló");
  await page.getByRole("link", { name: "← Illustrations" }).click();
  await expect(page).toHaveURL(/\/studio\/artworks$/, { timeout: 30_000 });
  await page.getByRole("link", { name: "+ Add new artwork" }).click();
  await expect(page).toHaveURL(/\/studio\/artworks\/new$/, { timeout: 30_000 });
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  // The language toggle (a Server Action) in both directions.
  await page
    .getByRole("group", { name: "Language" })
    .getByRole("button", { name: "ES" })
    .click();
  await expect(
    page.getByRole("link", { name: "Ilustraciones", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("group", { name: "Idioma" })
    .getByRole("button", { name: "EN" })
    .click();
  await expect(
    page.getByRole("link", { name: "Illustrations", exact: true }),
  ).toBeVisible();

  // Sign out, then the protected route sends us to the login.
  // Keyboard, because the dev-tools badge sits over this button in dev mode.
  await page.getByRole("button", { name: "Sign out" }).focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/studio\/login$/, { timeout: 30_000 });

  expect(problems).toEqual([]);
  await context.close();
});

test("public pages hydrate without mismatch errors, including reveals and cursor", async ({
  page,
}) => {
  const problems: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error" || message.type() === "warning") {
      problems.push(message.text());
    }
  });
  page.on("pageerror", (error) => problems.push(error.message));

  for (const path of [
    "/en",
    "/es",
    "/en/collections",
    HATS.en,
    FROG.en,
    "/es/cuaderno",
    "/en/about",
    "/es/contacto",
  ]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle"); // hydrated
    await page.mouse.move(200, 200);
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(400);
  }

  expect(
    problems.filter((text) => /hydrat|didn't match|did not match/i.test(text)),
  ).toEqual([]);
});
