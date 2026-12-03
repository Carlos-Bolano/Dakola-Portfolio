import { expect, test } from "@playwright/test";

const FROG = "/en/artwork/the-frog-who-dressed-up";
const FROG_ES = "/es/obra/la-rana-que-se-arreglo";
const GHOST = "/en/artwork/ghost-in-overalls";
const GHOST_ES = "/es/obra/fantasma-en-overol";
const HATS = "/en/collections/creatures-with-hats";
const NIGHT_ES = "/es/colecciones/luces-de-noche";

const sectionNames = [
  "The story",
  "Where it came from",
  "The making of",
  "Look closer",
  "Artist's note",
  "Artwork details",
  "Take it with you",
  "More little worlds",
];

test.describe("artwork detail", () => {
  test("a full artwork shows every section", async ({ page }) => {
    await page.goto(FROG);
    await expect(
      page.getByRole("heading", { level: 1, name: "The Frog Who Dressed Up" }),
    ).toBeVisible();
    for (const name of sectionNames) {
      await expect(page.getByRole("heading", { level: 2, name })).toBeVisible();
    }
    await expect(
      page.getByText("Nº 014 · 2025 / Character design"),
    ).toBeVisible();
    await expect(
      page.getByRole("list").filter({ hasText: "bow tie" }),
    ).toBeVisible();
    await expect(page.getByText("01 · Sketch")).toBeVisible();
    await expect(page.getByText("The hat, obviously").first()).toBeVisible();
    const downloads = page.getByRole("link", { name: /wallpaper|Printable/ });
    await expect(downloads).toHaveCount(3);
    // Downloads go through the endpoint that logs them, then redirects to the file.
    await expect(downloads.first()).toHaveAttribute(
      "href",
      /^\/api\/downloads\/[0-9a-f-]{36}\/phone$/,
    );
  });

  test("a minimal artwork shows only story, details and navigation", async ({
    page,
  }) => {
    await page.goto(GHOST);
    await expect(
      page.getByRole("heading", { level: 2, name: "The story" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { level: 2, name: "Artwork details" }),
    ).toBeVisible();
    for (const name of [
      "Where it came from",
      "The making of",
      "Look closer",
      "Artist's note",
      "Take it with you",
    ]) {
      await expect(page.getByRole("heading", { level: 2, name })).toHaveCount(
        0,
      );
    }
  });

  test("more little worlds lists three other artworks", async ({ page }) => {
    await page.goto(FROG);
    const section = page.locator("section[aria-labelledby='h-more']");
    const links = section.getByRole("link");
    await expect(links).toHaveCount(3);
    const hrefs = await links.evaluateAll((els) =>
      els.map((e) => e.getAttribute("href")),
    );
    expect(hrefs).not.toContain(FROG);
    // Same collection first: Turtle with Goggles shares Creatures with Hats.
    expect(hrefs[0]).toBe("/en/artwork/turtle-with-goggles");
  });

  test("previous and next link to the neighbors and wrap around", async ({
    page,
  }) => {
    await page.goto(FROG);
    const pager = page.getByRole("navigation", { name: "Previous / next" });
    await expect(pager.getByRole("link", { name: /Previous/ })).toBeVisible();
    await pager.getByRole("link", { name: /Next/ }).click();
    await expect(page).toHaveURL(/\/en\/artwork\/ghost-in-overalls$/);
    await page
      .getByRole("navigation", { name: "Previous / next" })
      .getByRole("link", { name: /Previous/ })
      .click();
    await expect(page).toHaveURL(new RegExp(`${FROG}$`));
  });

  test("back to collection returns to the collection", async ({ page }) => {
    await page.goto(FROG);
    await page.getByRole("link", { name: "← Back to collection" }).click();
    await expect(page).toHaveURL(new RegExp(`${HATS}$`));
  });

  test("the Spanish page uses Spanish copy and keeps the fallback note", async ({
    page,
  }) => {
    await page.goto(FROG_ES);
    for (const name of [
      "La historia",
      "De dónde vino",
      "Cómo se hizo",
      "Míralo de cerca",
      "Detalles de la obra",
      "Llévatelo contigo",
      "Más pequeños mundos",
    ]) {
      await expect(page.getByRole("heading", { level: 2, name })).toBeVisible();
    }
    await expect(page.getByText("01 · Boceto")).toBeVisible();
    const details = page.locator("section[aria-labelledby='h-det']");
    await expect(
      details.getByText("Gouache y lápices de color sobre papel"),
    ).toBeVisible();
    await expect(
      details.getByText("Dos pinceles cansados y uno bueno"),
    ).toBeVisible();
    await expect(details.getByText("Diseño de personajes")).toBeVisible();
    await expect(
      page.getByText("Nº 014 · 2025 / Diseño de personajes"),
    ).toBeVisible();
    await expect(page.getByRole("note")).toBeVisible();
    await expect(
      page.getByRole("link", { name: "← Volver a la colección" }),
    ).toBeVisible();
    await page.goto(GHOST_ES);
    await expect(page.getByRole("note")).toHaveCount(0);
    await expect(page.getByText("ARTWORK ·")).toHaveCount(0);
  });
});

test.describe("collection detail", () => {
  test("shows name, featured artwork and the next collection", async ({
    page,
  }) => {
    await page.goto(HATS);
    await expect(
      page.getByRole("heading", { level: 1, name: "Creatures with Hats" }),
    ).toBeVisible();
    await expect(page.getByText("Chapter 01 · 2 residents")).toBeVisible();
    await expect(
      page.getByRole("link", { name: /More little worlds\s*Misty Forest/ }),
    ).toHaveAttribute("href", "/en/collections/misty-forest");
  });

  test("masonry captions are revealed on keyboard focus", async ({ page }) => {
    await page.goto(HATS);
    const link = page
      .locator("ul")
      .getByRole("link", { name: /Turtle with Goggles/ });
    const caption = link.getByText("Turtle with Goggles", { exact: true });
    await expect(caption).toBeAttached();
    const opacity = () =>
      caption
        .locator("xpath=..")
        .evaluate((el) => getComputedStyle(el).opacity);
    expect(await opacity()).toBe("0");
    await link.focus();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Shift+Tab");
    await expect.poll(opacity).toBe("1");
  });

  test("Spanish collection uses Spanish copy", async ({ page }) => {
    await page.goto(NIGHT_ES);
    await expect(page.getByText(/Capítulo 05 · 2 residentes/)).toBeVisible();
    await expect(
      page.getByRole("link", { name: "← Todas las colecciones" }),
    ).toBeVisible();
    await expect(page.getByText("Más pequeños mundos")).toBeVisible();
  });
});

test.describe("mobile", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  for (const path of [FROG, GHOST, FROG_ES, HATS, NIGHT_ES]) {
    test(`${path} has no horizontal overflow`, async ({ page }) => {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }
});
