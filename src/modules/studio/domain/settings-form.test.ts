import { describe, expect, it } from "vitest";
import {
  normalizeInstagram,
  validateSettingsForm,
  type SettingsFormInput,
} from "./settings-form";

function form(patch: Partial<SettingsFormInput> = {}): SettingsFormInput {
  return {
    artistName: "DAKOLA",
    instagram: "@DAKOLA__",
    defaultLocale: "en",
    en: {
      tagline: "Illustrator",
      siteTitle: "DAKOLA",
      siteDescription: "Little worlds.",
      contactEmail: "hello@dakola.studio",
    },
    es: {
      tagline: "Ilustradora",
      siteTitle: "DAKOLA",
      siteDescription: "Pequeños mundos.",
      contactEmail: "hola@dakola.studio",
    },
    ...patch,
  };
}

describe("normalizeInstagram", () => {
  it.each([
    ["@DAKOLA__", "@DAKOLA__"],
    ["dakola", "@dakola"],
    ["  @dakola.art ", "@dakola.art"],
    ["https://instagram.com/dakola/", "@dakola"],
    ["https://www.instagram.com/dakola?igsh=abc", "@dakola"],
    ["instagram.com/dakola", "@dakola"],
  ])("turns %j into %j", (input, expected) => {
    expect(normalizeInstagram(input)).toBe(expected);
  });

  it("is null when empty and invalid for anything that is not a handle", () => {
    expect(normalizeInstagram("   ")).toBeNull();
    expect(normalizeInstagram("@")).toBe("invalid");
    expect(normalizeInstagram("not a handle")).toBe("invalid");
    expect(normalizeInstagram("https://example.com/dakola")).toBe("invalid");
  });
});

describe("validateSettingsForm", () => {
  it("accepts a complete form and normalizes the handle", () => {
    const result = validateSettingsForm(form({ instagram: "dakola" }));
    expect(result.ok && result.value.instagram).toBe("@dakola");
    expect(result.ok && result.value.translations.es.contactEmail).toBe(
      "hola@dakola.studio",
    );
  });

  it("allows blank optional fields", () => {
    const result = validateSettingsForm(
      form({
        instagram: "",
        en: { ...form().en, contactEmail: "" },
      }),
    );
    expect(result.ok && result.value.instagram).toBeNull();
    expect(result.ok && result.value.translations.en.contactEmail).toBe("");
  });

  it("requires a name and valid emails and handle", () => {
    const result = validateSettingsForm(
      form({
        artistName: " ",
        instagram: "no spaces",
        es: { ...form().es, contactEmail: "nope" },
      }),
    );
    expect(result).toEqual({
      ok: false,
      errors: {
        artistName: "required",
        instagram: "invalid",
        "es.contactEmail": "invalid",
      },
    });
  });

  it("only accepts en or es as the default language", () => {
    const result = validateSettingsForm({
      ...form(),
      defaultLocale: "fr",
    });
    expect(result).toEqual({
      ok: false,
      errors: { defaultLocale: "invalid" },
    });
  });

  it("limits lengths and rejects non-objects", () => {
    const long = validateSettingsForm(
      form({ en: { ...form().en, siteDescription: "x".repeat(501) } }),
    );
    expect(long).toEqual({
      ok: false,
      errors: { "en.siteDescription": "tooLong" },
    });
    expect(validateSettingsForm(undefined).ok).toBe(false);
  });
});
