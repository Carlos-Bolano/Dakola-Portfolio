import { describe, expect, it } from "vitest";
import {
  emptyArtworkForm,
  validateArtworkForm,
  type ArtworkFormInput,
} from "./artwork-form";

function form(patch: Partial<ArtworkFormInput> = {}): ArtworkFormInput {
  return { ...emptyArtworkForm(), ...patch };
}

function withEn(
  fields: Partial<ArtworkFormInput["en"]>,
  patch: Partial<ArtworkFormInput> = {},
): ArtworkFormInput {
  const base = emptyArtworkForm();
  return { ...base, ...patch, en: { ...base.en, ...fields } };
}

describe("validateArtworkForm", () => {
  it("accepts a completely blank draft", () => {
    const result = validateArtworkForm(emptyArtworkForm());
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value).toMatchObject({
      plateNo: null,
      year: null,
      collectionId: null,
      dimensions: null,
      status: "draft",
    });
    expect(result.value.translations.en.slug).toBe("");
  });

  it("reads numbers, the collection and blank-to-null facts", () => {
    const result = validateArtworkForm(
      form({
        plateNo: " 27 ",
        year: "2025",
        collectionId: "c0000000-0000-4000-8000-000000000001",
        dimensions: "  21 × 29.7 cm ",
      }),
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value).toMatchObject({
      plateNo: 27,
      year: 2025,
      collectionId: "c0000000-0000-4000-8000-000000000001",
      dimensions: "21 × 29.7 cm",
    });
  });

  it("flags numbers and ids that make no sense", () => {
    const result = validateArtworkForm(
      form({
        plateNo: "0",
        year: "20250",
        collectionId: "nope",
      }),
    );
    expect(result).toEqual({
      ok: false,
      errors: {
        plateNo: "invalid",
        year: "invalid",
        collectionId: "invalid",
      },
    });
    const decimals = validateArtworkForm(form({ plateNo: "1.5", year: "abc" }));
    expect(decimals.ok).toBe(false);
  });

  it("trims text but keeps line breaks inside it", () => {
    const result = validateArtworkForm(
      withEn({ title: "  Frog  ", story: "One.\n\nTwo.  " }),
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.translations.en.title).toBe("Frog");
    expect(result.value.translations.en.story).toBe("One.\n\nTwo.");
  });

  it("suggests the slug from the title when it is blank", () => {
    const result = validateArtworkForm(withEn({ title: "The Frog's Hat!" }));
    expect(result.ok && result.value.translations.en.slug).toBe(
      "the-frogs-hat",
    );
  });

  it("cleans up a typed slug instead of rejecting it", () => {
    const result = validateArtworkForm(withEn({ slug: " La Rana  Ñandú " }));
    expect(result.ok && result.value.translations.en.slug).toBe(
      "la-rana-nandu",
    );
  });

  it("rejects a slug with nothing usable in it", () => {
    expect(validateArtworkForm(withEn({ slug: "!!!" }))).toEqual({
      ok: false,
      errors: { "en.slug": "slugFormat" },
    });
  });

  it("gives Spanish the English slug when they are shared", () => {
    const base = emptyArtworkForm();
    const result = validateArtworkForm({
      ...base,
      sharedSlug: true,
      en: { ...base.en, title: "Frog" },
      es: { ...base.es, title: "Rana", slug: "ignored" },
    });
    expect(result.ok && result.value.translations.es.slug).toBe("frog");
  });

  it("derives the Spanish slug from its own title, then the English slug", () => {
    const base = emptyArtworkForm();
    const own = validateArtworkForm({
      ...base,
      en: { ...base.en, title: "Frog" },
      es: { ...base.es, title: "La rana" },
    });
    expect(own.ok && own.value.translations.es.slug).toBe("la-rana");

    const fallback = validateArtworkForm({
      ...base,
      en: { ...base.en, title: "Frog" },
    });
    expect(fallback.ok && fallback.value.translations.es.slug).toBe("frog");
  });

  it("limits how much can be written", () => {
    expect(validateArtworkForm(withEn({ title: "x".repeat(201) }))).toEqual({
      ok: false,
      errors: { "en.title": "tooLong" },
    });
    expect(validateArtworkForm(withEn({ story: "x".repeat(10_001) })).ok).toBe(
      false,
    );
  });

  it("refuses anything that is not a form", () => {
    for (const bad of [
      null,
      "x",
      3,
      [],
      {},
      { ...emptyArtworkForm(), en: 1 },
    ]) {
      expect(validateArtworkForm(bad).ok).toBe(false);
    }
    const wrongStatus = { ...emptyArtworkForm(), status: "archived" };
    expect(validateArtworkForm(wrongStatus)).toEqual({
      ok: false,
      errors: { status: "invalid" },
    });
  });
});
