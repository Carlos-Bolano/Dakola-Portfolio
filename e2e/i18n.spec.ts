import { expect, test } from "@playwright/test";

const ORIGIN = "http://localhost:3000";

const FROG = {
  en: "/en/artwork/the-frog-who-dressed-up",
  es: "/es/obra/la-rana-que-se-arreglo",
};

test.describe("locale negotiation at /", () => {
  test("follows Accept-Language", async ({ browser }) => {
    const es = await browser.newContext({ locale: "es-MX" });
    const page = await es.newPage();
    await page.goto("/");
    await expect(page).toHaveURL(/\/es$/);
    await es.close();

    const en = await browser.newContext({ locale: "en-US" });
    const enPage = await en.newPage();
    await enPage.goto("/");
    await expect(enPage).toHaveURL(/\/en$/);
    await en.close();
  });

  test("a remembered language beats Accept-Language", async ({ browser }) => {
    const context = await browser.newContext({ locale: "en-US" });
    await context.addCookies([
      { name: "NEXT_LOCALE", value: "es", url: ORIGIN },
    ]);
    const page = await context.newPage();
    await page.goto("/");
    await expect(page).toHaveURL(/\/es$/);
    await context.close();
  });

  test("choosing a language is remembered for the next visit", async ({
    browser,
  }) => {
    const context = await browser.newContext({ locale: "en-US" });
    const page = await context.newPage();
    await page.goto("/en/about");
    await page
      .locator("header")
      .getByRole("link", { name: "ES", exact: true })
      .click();
    await expect(page).toHaveURL(/\/es\/sobre-mi$/);
    await expect
      .poll(
        async () =>
          (await context.cookies()).find((c) => c.name === "NEXT_LOCALE")
            ?.value,
      )
      .toBe("es");
    await page.goto("/");
    await expect(page).toHaveURL(/\/es$/);
    await context.close();
  });
});

test.describe("localized routes", () => {
  const routes = [
    ["/en/collections", "/es/colecciones"],
    ["/en/sketchbook", "/es/cuaderno"],
    ["/en/about", "/es/sobre-mi"],
    ["/en/contact", "/es/contacto"],
  ] as const;

  for (const [en, es] of routes) {
    test(`${en} and ${es} render`, async ({ page }) => {
      for (const path of [en, es]) {
        const response = await page.goto(path);
        expect(response?.status()).toBe(200);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      }
    });
  }

  test("an internal pathname in the wrong language redirects", async ({
    page,
  }) => {
    await page.goto("/es/collections");
    await expect(page).toHaveURL(/\/es\/colecciones$/);
  });
});

test.describe("language switch and hreflang", () => {
  test("EN to ES on an artwork lands on its Spanish slug", async ({ page }) => {
    await page.goto(FROG.en);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await page
      .locator("header")
      .getByRole("link", { name: "ES", exact: true })
      .click();
    await expect(page).toHaveURL(new RegExp(`${FROG.es}$`));
    await expect(page.locator("html")).toHaveAttribute("lang", "es");
    await expect(
      page.getByRole("heading", { name: "La rana que se arregló" }),
    ).toBeVisible();
  });

  test("ES to EN on an artwork lands on its English slug", async ({ page }) => {
    await page.goto(FROG.es);
    await page
      .locator("header")
      .getByRole("link", { name: "EN", exact: true })
      .click();
    await expect(page).toHaveURL(new RegExp(`${FROG.en}$`));
  });

  test("the language switch marks the current language", async ({ page }) => {
    await page.goto(FROG.es);
    const header = page.locator("header");
    await expect(
      header.getByRole("link", { name: "ES", exact: true }),
    ).toHaveAttribute("aria-current", "true");
    await expect(
      header.getByRole("link", { name: "EN", exact: true }),
    ).not.toHaveAttribute("aria-current", "true");
  });

  test("collection pages map slugs across languages", async ({ page }) => {
    await page.goto("/es/colecciones/criaturas-con-sombrero");
    await page
      .locator("header")
      .getByRole("link", { name: "EN", exact: true })
      .click();
    await expect(page).toHaveURL(/\/en\/collections\/creatures-with-hats$/);
  });

  test("artwork pages emit hreflang alternates", async ({ page }) => {
    await page.goto(FROG.es);
    const alternates = await page
      .locator('link[rel="alternate"][hreflang]')
      .evaluateAll((links) =>
        Object.fromEntries(
          links.map((link) => [
            link.getAttribute("hreflang"),
            new URL((link as HTMLLinkElement).href).pathname,
          ]),
        ),
      );
    expect(alternates).toEqual({
      en: FROG.en,
      es: FROG.es,
      "x-default": FROG.en,
    });
  });

  test("static pages emit hreflang alternates", async ({ page }) => {
    await page.goto("/en/about");
    const alternates = await page
      .locator('link[rel="alternate"][hreflang]')
      .evaluateAll((links) =>
        Object.fromEntries(
          links.map((link) => [
            link.getAttribute("hreflang"),
            new URL((link as HTMLLinkElement).href).pathname,
          ]),
        ),
      );
    expect(alternates).toEqual({
      en: "/en/about",
      es: "/es/sobre-mi",
      "x-default": "/en/about",
    });
  });
});

test.describe("not found", () => {
  const cases = [
    ["en", "/en/artwork/does-not-exist", "Nobody lives here."],
    ["es", "/es/obra/no-existe", "Aquí no vive nadie."],
    ["en", "/en/collections/does-not-exist", "Nobody lives here."],
    ["es", "/es/colecciones/no-existe", "Aquí no vive nadie."],
    ["en", "/en/no/such/page", "Nobody lives here."],
    ["es", "/es/no/existe", "Aquí no vive nadie."],
  ] as const;

  for (const [locale, path, title] of cases) {
    test(`${path} is a styled ${locale} 404`, async ({ page }) => {
      await page.goto(path);
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      await expect(page.getByRole("heading", { name: title })).toBeVisible();
      await expect(page.locator("header")).toBeVisible();
      await expect(page).toHaveTitle(
        new RegExp(`^${title.replace(/\.$/, "")} — DAKOLA$`),
      );
      // Unknown slugs are rewritten to the 404 in the proxy; the page is also
      // marked noindex.
      await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute(
        "content",
        "noindex",
      );
    });
  }

  test("an unmatched path under a locale responds with status 404", async ({
    page,
  }) => {
    const response = await page.goto("/en/no/such/page");
    expect(response?.status()).toBe(404);
  });

  test("unknown detail slugs answer 404 on the very first request", async ({
    request,
  }) => {
    const unique = `nope-${Math.random().toString(36).slice(2, 10)}`;
    for (const path of [
      `/en/artwork/${unique}`,
      `/es/obra/${unique}`,
      `/en/collections/${unique}`,
      `/es/colecciones/${unique}`,
    ]) {
      const response = await request.get(path);
      expect(response.status(), path).toBe(404);
    }
  });

  test("real detail pages still answer 200", async ({ request }) => {
    for (const path of [
      FROG.en,
      FROG.es,
      "/en/collections/creatures-with-hats",
      "/es/colecciones/luces-de-noche",
    ]) {
      expect((await request.get(path)).status(), path).toBe(200);
    }
  });

  test("an English slug under the Spanish route is not found", async ({
    page,
  }) => {
    await page.goto("/es/obra/the-frog-who-dressed-up");
    await expect(
      page.getByRole("heading", { name: "Aquí no vive nadie." }),
    ).toBeVisible();
  });
});

test.describe("fallback note", () => {
  test("shows on a Spanish artwork missing its story and marks borrowed text", async ({
    page,
  }) => {
    await page.goto(FROG.es);
    await expect(
      page.getByText("Esta historia aún no está traducida"),
    ).toBeVisible();
    await expect(
      page.locator('main [lang="en"]', {
        hasText: "I found this one on a Tuesday",
      }),
    ).toBeVisible();
  });

  test("marks borrowed English alt text of pictures as English", async ({
    page,
  }) => {
    await page.goto(FROG.es);
    const hero = page.getByRole("img", {
      name: "A frog wearing a party hat and bow tie on a flat mustard background.",
    });
    await expect(hero.first()).toHaveAttribute("lang", "en");
    // Alt text written in Spanish carries no language override.
    await page.goto("/es/obra/fantasma-en-overol");
    await expect(page.locator('[role="img"][aria-label][lang]')).toHaveCount(0);
  });

  test("is absent when the page is fully translated", async ({ page }) => {
    await page.goto("/es/obra/fantasma-en-overol");
    await expect(page.getByRole("note")).toHaveCount(0);
  });
});

test.describe("shell", () => {
  test("desktop nav marks the active section", async ({ page }) => {
    await page.goto("/es/colecciones");
    const nav = page.locator("header nav");
    await expect(
      nav.getByRole("link", { name: "Colecciones", exact: true }),
    ).toHaveAttribute("aria-current", "page");
    await expect(
      nav.getByRole("link", { name: "Cuaderno", exact: true }),
    ).not.toHaveAttribute("aria-current", "page");
  });

  test("Collections stays active on an artwork page", async ({ page }) => {
    await page.goto(FROG.en);
    await expect(
      page
        .locator("header nav")
        .getByRole("link", { name: "Collections", exact: true }),
    ).toHaveAttribute("aria-current", "page");
  });

  test("footer shows settings data and the signature", async ({ page }) => {
    await page.goto("/es");
    const footer = page.locator("footer");
    await expect(footer).toContainText("Ilustradora y narradora visual");
    await expect(
      footer.getByRole("link", { name: "Instagram" }),
    ).toHaveAttribute("href", "https://instagram.com/DAKOLA__");
    await expect(footer.getByRole("link", { name: "Correo" })).toHaveAttribute(
      "href",
      "mailto:hola@dakola.studio",
    );
    await expect(footer.getByRole("img", { name: "Dakola" })).toBeVisible();
    await expect(footer).toContainText("© 2026 DAKOLA");
  });

  test("the artwork room themes the page, base pages are cream", async ({
    page,
  }) => {
    await page.goto(FROG.en);
    await expect(page.locator("[data-room]").first()).toHaveAttribute(
      "data-room",
      "mustard",
    );
    await page.goto("/en/sketchbook");
    await expect(page.locator("[data-room]").first()).toHaveAttribute(
      "data-room",
      "base",
    );
  });

  test("the design system sheet still renders outside the locale tree", async ({
    page,
  }) => {
    const response = await page.goto("/dev/design-system");
    expect(response?.status()).toBe(200);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
  });
});

test.describe("mobile menu", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("opens and closes with the keyboard and returns focus", async ({
    page,
  }) => {
    await page.goto("/en/about");
    const open = page.getByRole("button", { name: "Menu" });
    await expect(open).toBeVisible();
    await expect(page.locator("header nav").first()).toBeHidden();

    await open.focus();
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(
      dialog.getByRole("link", { name: "About", exact: true }),
    ).toHaveAttribute("aria-current", "page");

    // Focus stays inside the dialog while tabbing.
    for (let i = 0; i < 12; i++) await page.keyboard.press("Tab");
    expect(
      await page.evaluate(() => !!document.activeElement?.closest("dialog")),
    ).toBe(true);

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(open).toBeFocused();
  });

  test("the menu button reports whether the menu is open", async ({ page }) => {
    await page.goto("/en/about");
    const open = page.getByRole("button", { name: "Menu" });
    await expect(open).toHaveAttribute("aria-expanded", "false");
    await open.click();
    await expect(open).toHaveAttribute("aria-expanded", "true");
    const dialog = page.getByRole("dialog");
    // The language switch is set at 14px mono, as in the design.
    const size = await dialog
      .locator("[hreflang]")
      .first()
      .evaluate((el) => getComputedStyle(el).fontSize);
    expect(size).toBe("14px");
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(open).toHaveAttribute("aria-expanded", "false");
    await open.click();
    await dialog.getByRole("button", { name: "Close" }).click();
    await expect(open).toHaveAttribute("aria-expanded", "false");
  });

  test("menu links have large touch targets and Close works", async ({
    page,
  }) => {
    await page.goto("/es");
    await page.getByRole("button", { name: "Menú" }).click();
    const dialog = page.getByRole("dialog");
    for (const name of ["Colecciones", "Cuaderno", "Sobre mí", "Contacto"]) {
      const box = await dialog
        .getByRole("link", { name, exact: true })
        .boundingBox();
      expect(box?.height).toBeGreaterThanOrEqual(48);
    }
    await dialog.getByRole("button", { name: "Cerrar" }).click();
    await expect(dialog).toBeHidden();
  });

  test("the menu switches language", async ({ page }) => {
    await page.goto(FROG.en);
    await page.getByRole("button", { name: "Menu" }).click();
    await page
      .getByRole("dialog")
      .getByRole("link", { name: "ES", exact: true })
      .click();
    await expect(page).toHaveURL(new RegExp(`${FROG.es}$`));
  });
});
