import { describe, expect, it } from "vitest";
import type { SettingsTranslation } from "./settings";
import { resolveAbout } from "./about";

function translation(
  locale: "en" | "es",
  overrides: Partial<SettingsTranslation> = {},
): SettingsTranslation {
  return {
    locale,
    tagline: "",
    siteTitle: "",
    siteDescription: "",
    intro: "",
    aboutHeadline: `headline ${locale}`,
    aboutArtist: `artist ${locale}`,
    aboutApproach: `approach ${locale}`,
    aboutObsessions: [`one ${locale}`, `two ${locale}`],
    availableFor: `available ${locale}`,
    contactEmail: "",
    ...overrides,
  };
}

describe("resolveAbout", () => {
  it("uses the requested language when it is complete", () => {
    const about = resolveAbout("es", {
      en: translation("en"),
      es: translation("es"),
    });
    expect(about.text.values).toEqual({
      aboutHeadline: "headline es",
      aboutArtist: "artist es",
      aboutApproach: "approach es",
      availableFor: "available es",
    });
    expect(about.text.borrowedFields).toEqual([]);
    expect(about.obsessions).toEqual({ items: ["one es", "two es"] });
  });

  it("borrows each blank field from the other language and flags its lang", () => {
    const about = resolveAbout("es", {
      en: translation("en"),
      es: translation("es", { aboutApproach: "  ", availableFor: "" }),
    });
    expect(about.text.values.aboutApproach).toBe("approach en");
    expect(about.text.borrowed.aboutApproach).toBe("en");
    expect(about.text.borrowed.availableFor).toBe("en");
    expect(about.text.borrowed.aboutArtist).toBeUndefined();
  });

  it("borrows the whole obsessions list, never mixing languages", () => {
    const about = resolveAbout("en", {
      en: translation("en", { aboutObsessions: [] }),
      es: translation("es"),
    });
    expect(about.obsessions).toEqual({
      items: ["one es", "two es"],
      lang: "es",
    });
  });

  it("drops blank obsessions", () => {
    const about = resolveAbout("en", {
      en: translation("en", { aboutObsessions: ["Fog", " ", ""] }),
    });
    expect(about.obsessions).toEqual({ items: ["Fog"] });
  });

  it("returns empty content when nothing is seeded", () => {
    const about = resolveAbout("en", {});
    expect(about.text.values.aboutHeadline).toBe("");
    expect(about.obsessions).toEqual({ items: [] });
  });
});
