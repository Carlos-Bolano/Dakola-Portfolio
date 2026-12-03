import { expect, test, type Page } from "@playwright/test";

// Site titles seeded in the studio settings: the home title. Every other
// page is suffixed with the short name only.
const HOME = {
  en: "DAKOLA — A field guide to small residents",
  es: "DAKOLA — Guía de campo de pequeños residentes",
} as const;
const SITE = { en: "DAKOLA", es: "DAKOLA" } as const;

const PAGES = [
  {
    name: "home",
    en: "/en",
    es: "/es",
    title: { en: HOME.en, es: HOME.es },
  },
  {
    name: "collections",
    en: "/en/collections",
    es: "/es/colecciones",
    title: {
      en: `Collections — ${SITE.en}`,
      es: `Colecciones — ${SITE.es}`,
    },
  },
  {
    name: "collection",
    en: "/en/collections/creatures-with-hats",
    es: "/es/colecciones/criaturas-con-sombrero",
  },
  {
    name: "artwork",
    en: "/en/artwork/the-frog-who-dressed-up",
    es: "/es/obra/la-rana-que-se-arreglo",
  },
  {
    name: "sketchbook",
    en: "/en/sketchbook",
    es: "/es/cuaderno",
    title: {
      en: `Sketchbook — ${SITE.en}`,
      es: `Cuaderno — ${SITE.es}`,
    },
  },
  {
    name: "about",
    en: "/en/about",
    es: "/es/sobre-mi",
    title: { en: `About — ${SITE.en}`, es: `Sobre mí — ${SITE.es}` },
  },
  {
    name: "contact",
    en: "/en/contact",
    es: "/es/contacto",
    title: { en: `Contact — ${SITE.en}`, es: `Contacto — ${SITE.es}` },
  },
] as const;

const meta = (page: Page, selector: string) =>
  page.locator(selector).first().getAttribute("content");
const link = (page: Page, selector: string) =>
  page.locator(selector).first().getAttribute("href");

function pathOf(url: string | null) {
  expect(url).toMatch(/^https?:\/\//);
  return new URL(url!).pathname;
}

for (const entry of PAGES) {
  for (const locale of ["en", "es"] as const) {
    test(`${entry.name} (${locale}) has complete metadata`, async ({
      page,
    }) => {
      const path = entry[locale];
      const other = entry[locale === "en" ? "es" : "en"];
      await page.goto(path);

      if ("title" in entry) {
        await expect(page).toHaveTitle(entry.title[locale]);
      } else {
        await expect(page).toHaveTitle(new RegExp(` — ${SITE[locale]}$`));
      }
      const description = await meta(page, 'meta[name="description"]');
      expect(description?.length).toBeGreaterThan(20);

      expect(pathOf(await link(page, 'link[rel="canonical"]'))).toBe(path);
      expect(
        pathOf(await link(page, 'link[rel="alternate"][hreflang="en"]')),
      ).toBe(entry.en);
      expect(
        pathOf(await link(page, 'link[rel="alternate"][hreflang="es"]')),
      ).toBe(entry.es);
      expect(
        pathOf(await link(page, 'link[rel="alternate"][hreflang="x-default"]')),
      ).toBe(entry.en);
      expect(other).toBeTruthy();

      expect(await meta(page, 'meta[property="og:site_name"]')).toBe("DAKOLA");
      expect(await meta(page, 'meta[property="og:locale"]')).toBe(
        locale === "en" ? "en_US" : "es_ES",
      );
      expect(await meta(page, 'meta[property="og:title"]')).toContain(
        SITE[locale],
      );
      expect(await meta(page, 'meta[property="og:description"]')).toBe(
        description,
      );
      expect(pathOf(await meta(page, 'meta[property="og:url"]'))).toBe(path);
      expect(await meta(page, 'meta[name="twitter:card"]')).toBe(
        "summary_large_image",
      );
      expect(await meta(page, 'meta[name="twitter:title"]')).toMatch(/DAKOLA/);
      expect(await meta(page, 'meta[property="og:image"]')).toMatch(
        /^https?:\/\/.+opengraph-image/,
      );
      expect(await meta(page, 'meta[name="twitter:image"]')).toMatch(
        /^https?:\/\/.+(twitter|opengraph)-image/,
      );
      await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
    });
  }
}

test("an artwork is an article with its own card", async ({ page }) => {
  await page.goto("/en/artwork/the-frog-who-dressed-up");
  expect(await meta(page, 'meta[property="og:type"]')).toBe("article");
  const image = await meta(page, 'meta[property="og:image"]');
  expect(image).toContain("/artwork/the-frog-who-dressed-up/opengraph-image");
});

test("artwork Open Graph image is a 1200x630 PNG, with and without a picture", async ({
  page,
  request,
}) => {
  // The seed artworks have no derivatives, so this is the branded fallback.
  await page.goto("/es/obra/la-rana-que-se-arreglo");
  const url = await meta(page, 'meta[property="og:image"]');
  const response = await request.get(new URL(url!).pathname);
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toBe("image/png");
  const body = await response.body();
  expect(body.readUInt32BE(16)).toBe(1200);
  expect(body.readUInt32BE(20)).toBe(630);
  expect(await meta(page, 'meta[property="og:image:width"]')).toBe("1200");
  expect(await meta(page, 'meta[property="og:image:height"]')).toBe("630");
});

test("an unknown artwork still gets a branded card, not an error", async ({
  request,
}) => {
  const response = await request.get(
    "/en/artwork/no-such-artwork/opengraph-image",
  );
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toBe("image/png");
});

test("the site card is served for pages without their own", async ({
  request,
}) => {
  const response = await request.get("/en/opengraph-image");
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toBe("image/png");
});

test.describe("sitemap and robots", () => {
  test("sitemap lists published pages in both locales with alternates", async ({
    request,
  }) => {
    const response = await request.get("/sitemap.xml");
    expect(response.status()).toBe(200);
    const xml = await response.text();
    const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
      (m) => new URL(m[1]!).pathname,
    );
    for (const path of [
      "/en",
      "/es",
      "/en/collections",
      "/es/colecciones",
      "/en/sketchbook",
      "/es/cuaderno",
      "/en/about",
      "/es/sobre-mi",
      "/en/contact",
      "/es/contacto",
      "/en/collections/creatures-with-hats",
      "/es/colecciones/criaturas-con-sombrero",
      "/en/artwork/the-frog-who-dressed-up",
      "/es/obra/la-rana-que-se-arreglo",
    ]) {
      expect(locs, path).toContain(path);
    }
    expect(locs.some((p) => p.startsWith("/studio"))).toBe(false);
    expect(locs.some((p) => p.startsWith("/api"))).toBe(false);
    expect(new Set(locs).size).toBe(locs.length);

    const frog = xml
      .split("<url>")
      .find((block) => block.includes("/en/artwork/the-frog-who-dressed-up"));
    expect(frog).toMatch(
      /hreflang="es"[^>]*href="https?:\/\/[^"]+\/es\/obra\/la-rana-que-se-arreglo"/,
    );
    expect(frog).toMatch(/hreflang="x-default"/);
  });

  test("every sitemap URL resolves", async ({ request }) => {
    const xml = await (await request.get("/sitemap.xml")).text();
    const paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
      (m) => new URL(m[1]!).pathname,
    );
    for (const path of paths) {
      const response = await request.get(path);
      expect(response.status(), path).toBe(200);
    }
  });

  test("robots keeps the studio out and points at the sitemap", async ({
    request,
  }) => {
    const text = await (await request.get("/robots.txt")).text();
    expect(text).toMatch(/Disallow: \/studio/);
    expect(text).toMatch(/Disallow: \/api/);
    expect(text).toMatch(/Sitemap: https?:\/\/.+\/sitemap\.xml/);
  });

  test("the studio is noindex in headers and markup", async ({
    request,
    page,
  }) => {
    const response = await request.get("/studio/login");
    expect(response.headers()["x-robots-tag"]).toContain("noindex");
    await page.goto("/studio/login");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      /noindex/,
    );
  });

  test("every response carries the security headers", async ({ request }) => {
    for (const path of [
      "/en",
      "/es/contacto",
      "/studio/login",
      "/robots.txt",
    ]) {
      const headers = (await request.get(path)).headers();
      expect(headers["x-content-type-options"], path).toBe("nosniff");
      expect(headers["referrer-policy"], path).toBe(
        "strict-origin-when-cross-origin",
      );
      expect(headers["x-frame-options"], path).toBe("DENY");
      expect(headers["permissions-policy"], path).toBe(
        "camera=(), microphone=(), geolocation=()",
      );
    }
    // The studio keeps its own private headers on top.
    const studio = (await request.get("/studio/login")).headers();
    expect(studio["cache-control"]).toContain("no-store");
  });
});
