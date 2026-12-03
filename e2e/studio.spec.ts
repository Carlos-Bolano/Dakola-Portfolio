import { expect, test, type Page } from "@playwright/test";
import { ARTIST, VISITOR, signInThroughForm } from "./support/studio-auth";
import {
  artworkExists,
  cleanupThrowaway,
  createThrowawayArtwork,
  storageObjectExists,
} from "./support/studio-admin";

// One file at a time: the delete test adds a 14th artwork for a moment, which
// would break the row count of the list test if they ran in parallel.
test.describe.configure({ mode: "serial" });

const CALM_ERROR = "That didn't work — check your email and password.";

async function signInAsArtist(page: Page) {
  await signInThroughForm(page, ARTIST);
  await expect(page).toHaveURL(/\/studio$/);
}

function rowFor(page: Page, plate: string) {
  return page.getByTestId("artwork-row").filter({ hasText: plate });
}

test("an unauthenticated visitor is sent to the login", async ({ page }) => {
  for (const path of ["/studio", "/studio/artworks", "/studio/artworks/new"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/studio\/login$/);
  }
  await expect(
    page.getByRole("heading", { level: 1, name: "DAKOLA STUDIO" }),
  ).toBeVisible();
  // No registration and no password reset.
  await expect(page.getByRole("link")).toHaveCount(0);
});

test("the studio is never indexed", async ({ page, request }) => {
  const response = await request.get("/studio/login");
  expect(response.headers()["x-robots-tag"]).toContain("noindex");
  expect(response.headers()["cache-control"]).toContain("no-store");

  await page.goto("/studio/login");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    /noindex/,
  );

  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toMatch(/Disallow: \/studio/);
});

test("a wrong password shows a calm, non-revealing error", async ({ page }) => {
  await signInThroughForm(page, { email: ARTIST.email, password: "nope-nope" });
  await expect(page.locator("form").getByRole("alert")).toHaveText(CALM_ERROR);
  await expect(page).toHaveURL(/\/studio\/login$/);
  // The email is kept, the password is not.
  await expect(page.getByLabel("Email")).toHaveValue(ARTIST.email);
  await expect(page.getByLabel("Password")).toHaveValue("");

  // An unknown account gets exactly the same message.
  await signInThroughForm(page, {
    email: "nobody@dakola.test",
    password: "nope-nope",
  });
  await expect(page.locator("form").getByRole("alert")).toHaveText(CALM_ERROR);
});

test("a signed-in non-artist cannot get in", async ({ page }) => {
  await signInThroughForm(page, VISITOR);
  await expect(page.locator("form").getByRole("alert")).toHaveText(CALM_ERROR);
  await expect(page).toHaveURL(/\/studio\/login$/);

  // No session was kept.
  await page.goto("/studio/artworks");
  await expect(page).toHaveURL(/\/studio\/login$/);
});

test("the artist sees every artwork with status and EN/ES completeness", async ({
  page,
}) => {
  await signInAsArtist(page);
  await page.getByRole("link", { name: "Illustrations", exact: true }).click();
  await expect(page).toHaveURL(/\/studio\/artworks$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Illustrations" }),
  ).toBeVisible();

  await expect(page.getByTestId("artwork-row")).toHaveCount(13);

  const frog = rowFor(page, "Nº 014");
  await expect(frog).toContainText("The Frog Who Dressed Up");
  await expect(frog).toContainText("Creatures with Hats");
  await expect(frog).toContainText("Published");
  await expect(frog).toContainText("EN ✓ · ES draft");

  await expect(rowFor(page, "Nº 015")).toContainText("EN ✓ · ES ✓");
  await expect(rowFor(page, "Nº 024")).toContainText("EN ✓ · ES draft");
  const draft = rowFor(page, "Nº 026");
  await expect(draft).toContainText("Draft");
  await expect(draft).toContainText("EN ✓ · ES draft");
  // A draft has no public page to view.
  await expect(draft.getByRole("link", { name: /^View/ })).toHaveCount(0);
  await expect(frog.getByRole("link", { name: /^View/ })).toHaveAttribute(
    "href",
    "/en/artwork/the-frog-who-dressed-up",
  );

  await expect(
    page.getByRole("link", { name: "+ Add new artwork" }),
  ).toHaveAttribute("href", "/studio/artworks/new");
  await page.getByRole("link", { name: "+ Add new artwork" }).click();
  await expect(page).toHaveURL(/\/studio\/artworks\/new$/);
});

test("the studio language toggle switches the copy and persists", async ({
  page,
}) => {
  await signInAsArtist(page);
  await page.goto("/studio/artworks");
  const toggle = page.getByRole("group", { name: "Language" });
  await toggle.getByRole("button", { name: "ES" }).click();

  await expect(
    page.getByRole("heading", { level: 1, name: "Ilustraciones" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "+ Agregar nueva obra" }),
  ).toBeVisible();
  await expect(rowFor(page, "Nº 014")).toContainText("La rana que se arregló");
  await expect(rowFor(page, "Nº 014")).toContainText("EN ✓ · ES borrador");
  await expect(page.locator("[lang=es]").first()).toBeVisible();

  // Persists across reloads and navigation, independent of the public site.
  await page.reload();
  await expect(
    page.getByRole("heading", { level: 1, name: "Ilustraciones" }),
  ).toBeVisible();
  // The document language follows the studio language, not just a wrapper.
  await expect(page.locator("html")).toHaveAttribute("lang", "es");
  await page.getByRole("link", { name: "Colecciones", exact: true }).click();
  await expect(page.getByRole("button", { name: "Salir" })).toBeVisible();

  // ...and on the login page after signing out.
  await page.getByRole("button", { name: "Salir" }).click();
  await expect(page).toHaveURL(/\/studio\/login$/);
  await expect(page.getByLabel("Contraseña")).toBeVisible();
  await page
    .getByRole("group", { name: "Idioma" })
    .getByRole("button", { name: "EN" })
    .click();
  await expect(page.getByLabel("Password")).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});

test("deleting an artwork removes it from the list, the files and the public site", async ({
  page,
}) => {
  const throwaway = await createThrowawayArtwork();
  try {
    // The public page exists (and is now cached).
    await page.goto(`/en/artwork/${throwaway.slugEn}`);
    await expect(
      page.getByRole("heading", { level: 1, name: "E2E Throwaway" }),
    ).toBeVisible();

    await signInAsArtist(page);
    await page.goto("/studio/artworks");
    await expect(page.getByTestId("artwork-row")).toHaveCount(14);
    const row = page
      .getByTestId("artwork-row")
      .filter({ hasText: "E2E Throwaway" });
    await expect(row).toBeVisible();

    // Asks first; "Keep it" changes nothing.
    await row.getByRole("button", { name: /^Delete/ }).click();
    await expect(
      row.getByText("Delete “E2E Throwaway” for good? This can't be undone."),
    ).toBeVisible();
    await expect(row.getByRole("button", { name: "Keep it" })).toBeFocused();
    await row.getByRole("button", { name: "Keep it" }).click();
    await expect(row.getByRole("group")).toHaveCount(0);
    expect(await artworkExists(throwaway.id)).toBe(true);

    await row.getByRole("button", { name: /^Delete/ }).click();
    await row.getByRole("button", { name: "Yes, delete" }).click();

    await expect(page.getByRole("status")).toContainText(
      "✓ Deleted “E2E Throwaway”",
    );
    await expect(row).toHaveCount(0);
    await expect(page.getByTestId("artwork-row")).toHaveCount(13);

    // Gone from the database and both storage buckets...
    expect(await artworkExists(throwaway.id)).toBe(false);
    expect(await storageObjectExists("originals", throwaway.originalPath)).toBe(
      false,
    );
    expect(await storageObjectExists("media", throwaway.mediaPath)).toBe(false);

    // ...and from the public site, at once.
    for (const path of [
      `/en/artwork/${throwaway.slugEn}`,
      `/es/obra/${throwaway.slugEs}`,
    ]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(
        /Nobody lives here\.|Aquí no vive nadie\./,
      );
    }
    await page.goto("/studio/artworks");
    await expect(page.getByTestId("artwork-row")).toHaveCount(13);
  } finally {
    await cleanupThrowaway(throwaway);
  }
});

test("sign out ends the session", async ({ page }) => {
  await signInAsArtist(page);
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/studio\/login$/);
  await page.goto("/studio/artworks");
  await expect(page).toHaveURL(/\/studio\/login$/);
});

test("an artist who is already signed in skips the login", async ({ page }) => {
  await signInAsArtist(page);
  await page.goto("/studio/login");
  await expect(page).toHaveURL(/\/studio$/);
});
