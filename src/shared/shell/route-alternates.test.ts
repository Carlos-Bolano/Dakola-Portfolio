import { describe, expect, it } from "vitest";
import { entityHrefs, staticHrefs } from "./route-alternates";

describe("staticHrefs", () => {
  it("gives the localized URL of a route in every locale", () => {
    expect(staticHrefs("/about")).toEqual({
      en: "/en/about",
      es: "/es/sobre-mi",
    });
    expect(staticHrefs("/")).toEqual({ en: "/en", es: "/es" });
  });
});

describe("entityHrefs", () => {
  it("links the same entity under each locale's own slug", () => {
    const { switchHrefs, pageHrefs } = entityHrefs(
      "/artwork/[slug]",
      "/collections",
      { en: "the-frog", es: "la-rana" },
    );
    expect(switchHrefs).toEqual({
      en: "/en/artwork/the-frog",
      es: "/es/obra/la-rana",
    });
    expect(pageHrefs).toEqual(switchHrefs);
  });

  it("sends the switch to the section index when a locale has no slug", () => {
    const { switchHrefs, pageHrefs } = entityHrefs(
      "/artwork/[slug]",
      "/collections",
      { en: "the-frog" },
    );
    expect(switchHrefs).toEqual({
      en: "/en/artwork/the-frog",
      es: "/es/colecciones",
    });
    expect(pageHrefs).toEqual({ en: "/en/artwork/the-frog" });
  });
});
