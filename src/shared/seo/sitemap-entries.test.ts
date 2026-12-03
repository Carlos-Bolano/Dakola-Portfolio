import { describe, expect, it } from "vitest";
import { buildSitemapEntries, type SitemapSource } from "./sitemap-entries";

const SITE = "https://dakola.test";

const source: SitemapSource = {
  collections: [
    {
      slugs: { en: "misty-forest", es: "bosque-de-niebla" },
      lastModified: null,
    },
    { slugs: { en: "only-english", es: undefined }, lastModified: null },
  ],
  artworks: [
    {
      slugs: { en: "the-frog", es: "la-rana" },
      lastModified: "2025-03-01T10:00:00Z",
    },
    { slugs: { en: undefined, es: "solo-espanol" }, lastModified: null },
  ],
  hasSketches: true,
};

describe("buildSitemapEntries", () => {
  const entries = buildSitemapEntries(SITE, source);
  const byUrl = new Map(entries.map((e) => [e.url, e]));

  it("lists every static page in both locales with alternates", () => {
    expect(byUrl.get(`${SITE}/en/about`)?.alternates?.languages).toEqual({
      en: `${SITE}/en/about`,
      es: `${SITE}/es/sobre-mi`,
      "x-default": `${SITE}/en/about`,
    });
    for (const path of [
      "/en",
      "/es",
      "/es/sobre-mi",
      "/es/colecciones",
      "/es/cuaderno",
      "/es/contacto",
    ]) {
      expect(byUrl.has(`${SITE}${path}`), path).toBe(true);
    }
  });

  it("lists entity pages per locale that has a slug, with matching alternates", () => {
    expect(byUrl.get(`${SITE}/es/obra/la-rana`)?.alternates?.languages).toEqual(
      {
        en: `${SITE}/en/artwork/the-frog`,
        es: `${SITE}/es/obra/la-rana`,
        "x-default": `${SITE}/en/artwork/the-frog`,
      },
    );
    expect(byUrl.has(`${SITE}/en/collections/misty-forest`)).toBe(true);
    expect(byUrl.has(`${SITE}/es/colecciones/bosque-de-niebla`)).toBe(true);
  });

  it("omits a locale without a slug and alternates only to what exists", () => {
    expect(byUrl.has(`${SITE}/es/colecciones/only-english`)).toBe(false);
    expect(
      byUrl.get(`${SITE}/en/collections/only-english`)?.alternates?.languages,
    ).toEqual({
      en: `${SITE}/en/collections/only-english`,
      "x-default": `${SITE}/en/collections/only-english`,
    });
    expect(
      byUrl.get(`${SITE}/es/obra/solo-espanol`)?.alternates?.languages,
    ).toEqual({
      es: `${SITE}/es/obra/solo-espanol`,
      "x-default": `${SITE}/es/obra/solo-espanol`,
    });
  });

  it("encodes slugs and carries lastModified only when known", () => {
    const encoded = buildSitemapEntries(SITE, {
      collections: [],
      artworks: [{ slugs: { en: "a b", es: undefined }, lastModified: null }],
      hasSketches: true,
    });
    expect(encoded.some((e) => e.url === `${SITE}/en/artwork/a%20b`)).toBe(
      true,
    );
    expect(byUrl.get(`${SITE}/en/artwork/the-frog`)?.lastModified).toEqual(
      new Date("2025-03-01T10:00:00Z"),
    );
    expect(byUrl.get(`${SITE}/en/collections/misty-forest`)).not.toHaveProperty(
      "lastModified",
    );
  });

  it("leaves the sketchbook out while it has nothing published", () => {
    const none = buildSitemapEntries(SITE, { ...source, hasSketches: false });
    expect(none.some((e) => e.url.endsWith("/es/cuaderno"))).toBe(false);
    expect(none.some((e) => e.url.endsWith("/en/sketchbook"))).toBe(false);
  });
});
