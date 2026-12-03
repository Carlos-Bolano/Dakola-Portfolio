import { describe, expect, it } from "vitest";
import type { SettingsDraft } from "../domain/settings-form";
import type { SettingsStore } from "./admin-ports";
import { saveSettings } from "./save-settings";

function fakeStore() {
  const saved: SettingsDraft[] = [];
  const store: SettingsStore = {
    save: async (draft) => {
      saved.push(draft);
    },
  };
  return { store, saved };
}

const FORM = {
  artistName: "DAKOLA",
  instagram: "https://instagram.com/dakola",
  defaultLocale: "es",
  en: {
    tagline: "T",
    siteTitle: "S",
    siteDescription: "D",
    contactEmail: "hello@x.test",
  },
  es: {
    tagline: "T",
    siteTitle: "S",
    siteDescription: "D",
    contactEmail: "hola@x.test",
  },
};

describe("saveSettings", () => {
  it("stores the normalized draft", async () => {
    const { store, saved } = fakeStore();
    expect(await saveSettings(store, FORM)).toEqual({ ok: true });
    expect(saved[0]?.instagram).toBe("@dakola");
    expect(saved[0]?.defaultLocale).toBe("es");
    expect(saved[0]?.translations.es.contactEmail).toBe("hola@x.test");
  });

  it("stores nothing when the form is invalid", async () => {
    const { store, saved } = fakeStore();
    const result = await saveSettings(store, { ...FORM, artistName: "" });
    expect(result).toEqual({
      ok: false,
      kind: "invalid",
      errors: { artistName: "required" },
    });
    expect(saved).toEqual([]);
  });
});
