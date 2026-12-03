import { expect, test } from "@playwright/test";

const HOME = { en: "/en", es: "/es" };

const sections = {
  en: [
    "A little introduction",
    "Places they live",
    "Selected little worlds",
    "From the sketchbook",
    "The observer behind the notebook.",
    "@DAKOLA__",
    "Have a little world of your own?",
  ],
  es: [
    "Una pequeña introducción",
    "Lugares donde viven",
    "Pequeños mundos escogidos",
    "Del cuaderno",
    "La que observa detrás del cuaderno.",
    "@DAKOLA__",
    "¿Tienes un pequeño mundo propio?",
  ],
};

for (const locale of ["en", "es"] as const) {
  test(`home (${locale}) shows its sections in order`, async ({ page }) => {
    await page.goto(HOME[locale]);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      locale === "en"
        ? "A field guide to the small residents who live at the edges of my pages."
        : "Una guía de campo de los pequeños residentes que viven en las orillas de mis páginas.",
    );
    const headings = await page
      .locator("main h2")
      .evaluateAll((els) => els.map((e) => e.textContent?.trim()));
    expect(headings).toEqual(sections[locale]);
  });
}

test("home has one marginalia and takes the intro from settings", async ({
  page,
}) => {
  await page.goto(HOME.en);
  await expect(page.getByText("this one is shy →")).toHaveCount(1);
  await expect(
    page.getByText(/I'm Dakola\. I paint quiet creatures/),
  ).toBeVisible();
});

test("featured collections link to their localized pages", async ({ page }) => {
  const expected = {
    en: [
      "/en/collections/creatures-with-hats",
      "/en/collections/misty-forest",
      "/en/collections/october-things",
      "/en/collections/small-people",
    ],
    es: [
      "/es/colecciones/criaturas-con-sombrero",
      "/es/colecciones/bosque-de-niebla",
      "/es/colecciones/cosas-de-octubre",
      "/es/colecciones/gente-pequena",
    ],
  };
  for (const locale of ["en", "es"] as const) {
    await page.goto(HOME[locale]);
    const links = page
      .locator("section[aria-labelledby='h-fc']")
      .getByRole("link");
    await expect(links).toHaveCount(4);
    expect(
      await links.evaluateAll((els) => els.map((e) => e.getAttribute("href"))),
    ).toEqual(expected[locale]);
  }
  await page.goto(HOME.en);
  await page
    .locator("section[aria-labelledby='h-fc']")
    .getByRole("link", { name: /Misty Forest/ })
    .click();
  await expect(page).toHaveURL(/\/en\/collections\/misty-forest$/);
});

test("selected little worlds shows 5 to 8 artworks, not the hero one", async ({
  page,
}) => {
  await page.goto(HOME.en);
  await expect(
    page
      .locator("main section")
      .first()
      .getByRole("link", { name: /The Frog Who Dressed Up/ }),
  ).toBeVisible();
  const selected = page.locator("section[aria-labelledby='h-sel']");
  const count = await selected.locator("ul > li").count();
  expect(count).toBeGreaterThanOrEqual(5);
  expect(count).toBeLessThanOrEqual(8);
  await expect(
    selected.getByRole("link", { name: /The Frog Who Dressed Up/ }),
  ).toHaveCount(0);
});

test("the sketchbook strip links to the sketchbook with fixed tilts", async ({
  page,
}) => {
  await page.goto(HOME.es);
  const cards = page.locator("section[aria-labelledby='h-sk'] ul a");
  await expect(cards).toHaveCount(5);
  await expect(cards.first()).toHaveAttribute("href", "/es/cuaderno");
  const tilt = () =>
    cards.first().evaluate((el) => getComputedStyle(el).transform);
  const first = await tilt();
  expect(first).not.toBe("none");
  await page.reload();
  expect(await tilt()).toBe(first);
});

test("meet the artist, Instagram and the final call link onward", async ({
  page,
}) => {
  await page.goto(HOME.en);
  await expect(
    page.getByRole("link", { name: "MEET DAKOLA →" }),
  ).toHaveAttribute("href", "/en/about");
  await expect(
    page.getByRole("link", { name: "Get in touch" }),
  ).toHaveAttribute("href", "/en/contact");
  await expect(
    page.getByRole("link", { name: "Follow the process →" }),
  ).toHaveAttribute("href", "https://instagram.com/DAKOLA__");
  const offers = page.locator("section[aria-labelledby='h-cta'] ul");
  for (const name of [
    "Editorial",
    "Character design",
    "Commissions",
    "Collaborations",
  ]) {
    await expect(offers.getByText(name)).toBeVisible();
  }
});

test.describe("collections index", () => {
  test("lists published collections and the sketchbook card with counts", async ({
    page,
  }) => {
    await page.goto("/en/collections");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Chapters of a very small world.",
    );
    const cards = page.locator("main ul > li > a");
    await expect(cards).toHaveCount(6);
    await expect(cards.nth(0)).toContainText("Chapter 01");
    await expect(cards.nth(0)).toContainText("Creatures with Hats");
    await expect(cards.nth(0)).toContainText("2 residents");
    await expect(cards.nth(0)).toHaveAttribute(
      "href",
      "/en/collections/creatures-with-hats",
    );
    await expect(cards.nth(5)).toContainText("Sketchbook");
    await expect(cards.nth(5)).toContainText("9 pages");
    await expect(cards.nth(5)).toHaveAttribute("href", "/en/sketchbook");
  });

  test("uses Spanish copy and localized links", async ({ page }) => {
    await page.goto("/es/colecciones");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Capítulos de un mundo muy pequeño.",
    );
    const cards = page.locator("main ul > li > a");
    await expect(cards.nth(1)).toHaveAttribute(
      "href",
      "/es/colecciones/bosque-de-niebla",
    );
    await expect(cards.nth(5)).toContainText("Cuaderno");
    await expect(cards.nth(5)).toContainText("9 páginas");
    await expect(cards.nth(5)).toHaveAttribute("href", "/es/cuaderno");
  });
});

test.describe("mobile", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  for (const path of [HOME.en, HOME.es, "/en/collections", "/es/colecciones"]) {
    test(`${path} has no horizontal page overflow`, async ({ page }) => {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }

  test("the featured collections strip scrolls sideways by keyboard", async ({
    page,
  }) => {
    await page.goto(HOME.en);
    await page.waitForLoadState("networkidle");
    const strip = page.getByRole("list", { name: /Featured collections/ });
    const metrics = await strip.evaluate((el) => ({
      scrollable: el.scrollWidth > el.clientWidth,
      left: el.scrollLeft,
    }));
    expect(metrics.scrollable).toBe(true);
    await strip.focus();
    await expect(strip).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect
      .poll(() => strip.evaluate((el) => el.scrollLeft))
      .toBeGreaterThan(metrics.left);
  });
});
