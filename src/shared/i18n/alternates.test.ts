import { describe, expect, it } from "vitest";
import { buildAlternates } from "./alternates";

describe("buildAlternates", () => {
  it("emits canonical, hreflang languages and x-default (default locale)", () => {
    expect(
      buildAlternates("es", { en: "/en/artwork/frog", es: "/es/obra/rana" }),
    ).toEqual({
      canonical: "/es/obra/rana",
      languages: {
        en: "/en/artwork/frog",
        es: "/es/obra/rana",
        "x-default": "/en/artwork/frog",
      },
    });
  });

  it("omits locales without a counterpart", () => {
    expect(buildAlternates("en", { en: "/en/artwork/frog" })).toEqual({
      canonical: "/en/artwork/frog",
      languages: { en: "/en/artwork/frog", "x-default": "/en/artwork/frog" },
    });
  });

  it("points x-default at the available locale when the default is missing", () => {
    expect(buildAlternates("es", { es: "/es/obra/rana" }).languages).toEqual({
      es: "/es/obra/rana",
      "x-default": "/es/obra/rana",
    });
  });
});
