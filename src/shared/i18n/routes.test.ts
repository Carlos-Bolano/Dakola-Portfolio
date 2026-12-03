import { describe, expect, it } from "vitest";
import { localizedHref, PATHNAMES } from "./routes";

describe("localized pathnames", () => {
  it("maps every public route to its Spanish name", () => {
    expect(PATHNAMES).toEqual({
      "/": { en: "/", es: "/" },
      "/collections": { en: "/collections", es: "/colecciones" },
      "/collections/[slug]": {
        en: "/collections/[slug]",
        es: "/colecciones/[slug]",
      },
      "/artwork/[slug]": { en: "/artwork/[slug]", es: "/obra/[slug]" },
      "/sketchbook": { en: "/sketchbook", es: "/cuaderno" },
      "/about": { en: "/about", es: "/sobre-mi" },
      "/contact": { en: "/contact", es: "/contacto" },
    });
  });
});

describe("localizedHref", () => {
  it("prefixes the locale and translates the pathname", () => {
    expect(localizedHref("en", "/collections")).toBe("/en/collections");
    expect(localizedHref("es", "/collections")).toBe("/es/colecciones");
    expect(localizedHref("es", "/about")).toBe("/es/sobre-mi");
  });

  it("keeps the home route at the bare locale", () => {
    expect(localizedHref("en", "/")).toBe("/en");
    expect(localizedHref("es", "/")).toBe("/es");
  });

  it("fills dynamic params with the locale's own slug", () => {
    expect(localizedHref("en", "/artwork/[slug]", { slug: "frog" })).toBe(
      "/en/artwork/frog",
    );
    expect(localizedHref("es", "/artwork/[slug]", { slug: "rana" })).toBe(
      "/es/obra/rana",
    );
  });

  it("encodes params", () => {
    expect(localizedHref("es", "/collections/[slug]", { slug: "a b" })).toBe(
      "/es/colecciones/a%20b",
    );
  });

  it("throws when a dynamic param is missing", () => {
    expect(() => localizedHref("en", "/artwork/[slug]")).toThrow();
  });
});
