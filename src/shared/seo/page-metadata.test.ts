import { describe, expect, it } from "vitest";
import { buildPageMetadata, openGraphLocale } from "./page-metadata";

const hrefs = { en: "/en/about", es: "/es/sobre-mi" };

describe("openGraphLocale", () => {
  it("maps app locales to Open Graph locales", () => {
    expect(openGraphLocale("en")).toBe("en_US");
    expect(openGraphLocale("es")).toBe("es_ES");
  });
});

describe("buildPageMetadata", () => {
  it("sets title, description, canonical and hreflang alternates", () => {
    const m = buildPageMetadata({
      locale: "es",
      title: "Sobre mí",
      description: "Quien dibuja.",
      hrefs,
    });
    expect(m.title).toBe("Sobre mí");
    expect(m.description).toBe("Quien dibuja.");
    expect(m.alternates).toEqual({
      canonical: "/es/sobre-mi",
      languages: {
        en: "/en/about",
        es: "/es/sobre-mi",
        "x-default": "/en/about",
      },
    });
  });

  it("builds Open Graph and Twitter cards from the same text", () => {
    const m = buildPageMetadata({
      locale: "es",
      title: "Sobre mí",
      description: "Quien dibuja.",
      hrefs,
    });
    expect(m.openGraph).toMatchObject({
      type: "website",
      siteName: "DAKOLA",
      url: "/es/sobre-mi",
      title: "Sobre mí — DAKOLA",
      description: "Quien dibuja.",
      locale: "es_ES",
      alternateLocale: ["en_US"],
    });
    expect(m.twitter).toMatchObject({
      card: "summary_large_image",
      title: "Sobre mí — DAKOLA",
      description: "Quien dibuja.",
    });
  });

  it("uses an absolute title for the home page", () => {
    const m = buildPageMetadata({
      locale: "en",
      title: null,
      description: "d",
      hrefs: { en: "/en", es: "/es" },
    });
    expect(m.title).toEqual({ absolute: "DAKOLA" });
    expect(m.openGraph).toMatchObject({ title: "DAKOLA" });
  });

  it("only alternates to locales that have the page", () => {
    const m = buildPageMetadata({
      locale: "es",
      title: "Obra",
      hrefs: { es: "/es/obra/x" },
    });
    expect(m.openGraph).toMatchObject({ alternateLocale: [] });
    expect(m.alternates?.languages).toEqual({
      es: "/es/obra/x",
      "x-default": "/es/obra/x",
    });
    expect(m.description).toBeUndefined();
  });

  it("names the site card for pages whose segment has none", () => {
    const m = buildPageMetadata({
      locale: "es",
      title: "Sobre mí",
      hrefs,
      inheritCard: true,
    });
    expect(m.openGraph).toMatchObject({
      images: [{ url: "/es/opengraph-image", width: 1200, height: 630 }],
    });
    expect(m.twitter).toMatchObject({ images: ["/es/opengraph-image"] });
    expect(
      buildPageMetadata({ locale: "es", title: "x", hrefs }).openGraph,
    ).not.toHaveProperty("images");
  });

  it("marks article pages", () => {
    const m = buildPageMetadata({
      locale: "en",
      title: "T",
      hrefs: { en: "/en/artwork/t" },
      type: "article",
    });
    expect(m.openGraph).toMatchObject({ type: "article" });
  });
});
