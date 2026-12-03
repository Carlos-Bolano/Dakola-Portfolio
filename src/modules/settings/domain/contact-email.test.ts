import { describe, expect, it } from "vitest";
import { resolveContactEmail } from "./contact-email";
import type { SettingsRecord } from "./settings";

function record(
  en: string,
  es: string,
  email: string | null = "legacy@dakola.studio",
): SettingsRecord {
  const tr = (locale: "en" | "es", contactEmail: string) => ({
    locale,
    tagline: "",
    siteTitle: "",
    siteDescription: "",
    intro: "",
    aboutHeadline: "",
    aboutArtist: "",
    aboutApproach: "",
    aboutObsessions: [],
    availableFor: "",
    contactEmail,
  });
  return {
    settings: {
      artistName: "D",
      email,
      instagram: null,
      defaultLocale: "en",
    },
    translations: { en: tr("en", en), es: tr("es", es) },
  };
}

describe("resolveContactEmail", () => {
  it("shows the address written for the visitor's language", () => {
    const settings = record("hello@x.test", "hola@x.test");
    expect(resolveContactEmail("en", settings)).toBe("hello@x.test");
    expect(resolveContactEmail("es", settings)).toBe("hola@x.test");
  });

  it("borrows the other language's address, then the general email", () => {
    expect(resolveContactEmail("es", record("hello@x.test", " "))).toBe(
      "hello@x.test",
    );
    expect(resolveContactEmail("en", record("", ""))).toBe(
      "legacy@dakola.studio",
    );
  });

  it("is null when there is no address at all or no settings", () => {
    expect(resolveContactEmail("en", record("", "", null))).toBeNull();
    expect(resolveContactEmail("en", null)).toBeNull();
  });
});
