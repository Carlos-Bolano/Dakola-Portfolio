import { describe, expect, it } from "vitest";
import type { SettingsRecord } from "@/modules/settings/domain/settings";
import { toSettingsForm } from "./settings-admin-model";

const RECORD: SettingsRecord = {
  settings: {
    artistName: "DAKOLA",
    email: "hello@dakola.studio",
    instagram: "@DAKOLA__",
    defaultLocale: "es",
  },
  translations: {
    en: {
      locale: "en",
      tagline: "Illustrator",
      siteTitle: "Title",
      siteDescription: "Desc",
      intro: "",
      aboutHeadline: "",
      aboutArtist: "",
      aboutApproach: "",
      aboutObsessions: [],
      availableFor: "",
      contactEmail: "hello@dakola.studio",
    },
  },
};

describe("toSettingsForm", () => {
  it("fills the form from stored settings, with blanks for a missing language", () => {
    const form = toSettingsForm(RECORD);
    expect(form.artistName).toBe("DAKOLA");
    expect(form.instagram).toBe("@DAKOLA__");
    expect(form.defaultLocale).toBe("es");
    expect(form.en.contactEmail).toBe("hello@dakola.studio");
    expect(form.es).toEqual({
      tagline: "",
      siteTitle: "",
      siteDescription: "",
      contactEmail: "",
    });
  });

  it("starts empty (English default) when nothing is stored yet", () => {
    const form = toSettingsForm(null);
    expect(form.artistName).toBe("");
    expect(form.defaultLocale).toBe("en");
  });
});
