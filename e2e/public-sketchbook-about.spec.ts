import { expect, test, type Page } from "@playwright/test";

const SKETCHBOOK = { en: "/en/sketchbook", es: "/es/cuaderno" };
const ABOUT = { en: "/en/about", es: "/es/sobre-mi" };

const CAPTIONS = {
  en: [
    "Frog, hat options",
    "Color test · mustard vs. plum",
    "Ghost, first try",
    "Lemons ×12",
    "WIP · a very tall witch",
    "Hands (difficult)",
    "Fern study",
    "Turtle goggles, 3 kinds",
    "Doodle from a bus",
  ],
  es: [
    "Rana, opciones de sombrero",
    "Prueba de color · mostaza o ciruela",
    "Fantasma, primer intento",
    "Limones ×12",
    "En proceso · una bruja muy alta",
    "Manos (difíciles)",
    "Estudio de helechos",
    "Gafas de tortuga, 3 tipos",
    "Garabato en un autobús",
  ],
};

async function tilts(page: Page) {
  return page
    .locator("main figure")
    .evaluateAll((els) => els.map((el) => getComputedStyle(el).transform));
}

for (const locale of ["en", "es"] as const) {
  test(`sketchbook (${locale}) shows captioned, tilted sketches`, async ({
    page,
  }) => {
    await page.goto(SKETCHBOOK[locale]);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      locale === "en"
        ? "Things I draw before I know what they are."
        : "Cosas que dibujo antes de saber qué son.",
    );
    const captions = page.locator("main figure figcaption");
    await expect(captions).toHaveText(CAPTIONS[locale]);

    const transforms = await tilts(page);
    expect(transforms).toHaveLength(9);
    for (const transform of transforms) expect(transform).not.toBe("none");
    // Several distinct small angles, never a uniform grid.
    expect(new Set(transforms).size).toBeGreaterThan(3);

    // Restrained tape: only the sketches flagged with it (3 in the seed).
    await expect(page.locator("main figure span[aria-hidden]")).toHaveCount(3);
    // No detail pages: nothing in the grid is a link.
    await expect(page.locator("main figure a")).toHaveCount(0);
    await expect(page.getByText("not finished. maybe never ↑")).toHaveCount(
      locale === "en" ? 1 : 0,
    );
  });
}

test("sketch tilts are fixed across reloads", async ({ page }) => {
  await page.goto(SKETCHBOOK.en);
  const first = await tilts(page);
  await page.reload();
  expect(await tilts(page)).toEqual(first);
});

test("sketch images carry meaningful alt text from the translation", async ({
  page,
}) => {
  await page.goto(SKETCHBOOK.es);
  await expect(
    page.getByRole("img", {
      name: "Boceto (marcador): Rana, opciones de sombrero",
    }),
  ).toBeVisible();
});

const ABOUT_HEADINGS = {
  en: [
    "About the artist",
    "Artistic approach",
    "Current obsessions",
    "Available for",
  ],
  es: [
    "Sobre la artista",
    "Cómo trabajo",
    "Obsesiones del momento",
    "Disponible para",
  ],
};

for (const locale of ["en", "es"] as const) {
  test(`about (${locale}) shows its sections in order with settings copy`, async ({
    page,
  }) => {
    await page.goto(ABOUT[locale]);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      locale === "en"
        ? "I keep a notebook of creatures who didn't ask to be noticed."
        : "Llevo un cuaderno de criaturas que no pidieron ser vistas.",
    );
    await expect(
      page.getByText(locale === "en" ? "Meet Dakola" : "Conoce a Dakola", {
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      page.getByText(
        locale === "en"
          ? "Portrait or self-illustration"
          : "Retrato o autorretrato ilustrado",
      ),
    ).toBeVisible();

    const headings = await page
      .locator("main h2")
      .evaluateAll((els) => els.map((e) => e.textContent?.trim()));
    expect(headings).toEqual(ABOUT_HEADINGS[locale]);

    // Document order: eyebrow and h1, then the four sections.
    const order = await page.locator("main").evaluate((main) => {
      const pos = (el: Element | null) =>
        el ? Array.from(main.querySelectorAll("*")).indexOf(el) : -1;
      return [
        pos(main.querySelector("h1")),
        ...Array.from(main.querySelectorAll("h2")).map(pos),
      ];
    });
    expect([...order].sort((a, b) => a - b)).toEqual(order);

    const obsessions = page.locator("main ul > li");
    await expect(obsessions).toHaveCount(4);
    await expect(obsessions.first()).toHaveText(
      locale === "en"
        ? "Fog that behaves like a character"
        : "La niebla que se porta como personaje",
    );
    // Hat bullets are decorative.
    await expect(
      obsessions.first().locator("svg[aria-hidden='true']"),
    ).toHaveCount(1);

    await expect(
      page.getByRole("link", {
        name: locale === "en" ? "Write to me →" : "Escríbeme →",
      }),
    ).toHaveAttribute("href", locale === "en" ? "/en/contact" : "/es/contacto");
  });
}

test.describe("mobile", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  for (const path of [
    SKETCHBOOK.en,
    SKETCHBOOK.es,
    ABOUT.en,
    ABOUT.es,
    "/en/contact",
    "/es/contacto",
  ]) {
    test(`${path} has no horizontal page overflow`, async ({ page }) => {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }
});
