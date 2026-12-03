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
  await page
    .locator("header")
    .getByRole("link", { name: "ES", exact: true })
    .click();
  await expect(page).toHaveURL(new RegExp(`${FROG.es}$`));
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
  await expect(page).toHaveURL(/\/studio$/);
  await page.waitForLoadState("networkidle"); // wait for hydration
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  const nav = page.getByRole("navigation", { name: "Studio sections" });
  for (const [name, path] of [
    ["Illustrations", "/studio/artworks"],
    ["Collections", "/studio/collections"],
    ["Analytics", "/studio/analytics"],
    ["Settings", "/studio/settings"],
    ["Dashboard", "/studio"],
    ["Illustrations", "/studio/artworks"],
  ] as const) {
    await nav.getByRole("link", { name, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`${path}$`), { timeout: 30_000 });
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }

  await page.getByRole("link", { name: "+ Add new artwork" }).click();
  await expect(page).toHaveURL(/\/studio\/artworks\/new$/);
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
  await expect(page).toHaveURL(/\/studio\/login$/);

  expect(problems).toEqual([]);
  await context.close();
});
