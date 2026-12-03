import { describe, expect, it } from "vitest";
import { emptyArtworkForm } from "./artwork-form";
import { slugsAfterSave, toArtworkForm, toEditorImage } from "./editor-model";

const artwork = {
  plateNo: 14,
  year: 2025,
  collectionId: "c0000000-0000-4000-8000-000000000001",
  dimensions: "21 × 29.7 cm",
  status: "published" as const,
  showProcess: true,
  showInspiration: false,
  showArtistNote: true,
  downloadsEnabled: true,
};

const en = { ...emptyArtworkForm().en, title: "Frog", slug: "frog" };
const es = { ...emptyArtworkForm().es, title: "Rana", slug: "rana" };

describe("toArtworkForm", () => {
  it("turns stored values into the strings the form edits", () => {
    const form = toArtworkForm(artwork, { en, es });
    expect(form).toMatchObject({
      plateNo: "14",
      year: "2025",
      collectionId: "c0000000-0000-4000-8000-000000000001",
      dimensions: "21 × 29.7 cm",
      status: "published",
      showInspiration: false,
      downloadsEnabled: true,
    });
    expect(form.en.title).toBe("Frog");
  });

  it("uses empty strings for missing values and languages", () => {
    const form = toArtworkForm(
      { ...artwork, year: null, collectionId: null, dimensions: null },
      { en },
    );
    expect(form).toMatchObject({ year: "", collectionId: "", dimensions: "" });
    expect(form.es).toEqual(emptyArtworkForm().es);
  });

  it("shares the slug when both languages use the same one", () => {
    expect(toArtworkForm(artwork, { en, es }).sharedSlug).toBe(false);
    expect(
      toArtworkForm(artwork, { en, es: { ...es, slug: "frog" } }).sharedSlug,
    ).toBe(true);
  });

  it("does not share the slug before Spanish has any text", () => {
    // No Spanish row at all.
    const none = toArtworkForm(artwork, { en });
    expect(none.sharedSlug).toBe(false);
    expect(none.es.slug).toBe("");
    // An English-only draft saved once: Spanish stored with the English slug
    // as a placeholder. It must come back empty and unshared.
    const placeholder = toArtworkForm(artwork, {
      en,
      es: { ...emptyArtworkForm().es, slug: "frog" },
    });
    expect(placeholder.sharedSlug).toBe(false);
    expect(placeholder.es.slug).toBe("");
  });

  it("keeps a Spanish slug that has text, even when it equals English", () => {
    const form = toArtworkForm(artwork, {
      en,
      es: { ...es, title: "Frog", slug: "frog" },
    });
    expect(form.sharedSlug).toBe(true);
    expect(form.es.slug).toBe("frog");
  });
});

describe("toEditorImage", () => {
  it("fills in empty texts for languages without a translation", () => {
    expect(
      toEditorImage({
        id: "i1",
        kind: "process",
        sort: 2,
        variants: { "480": "a/480.webp" },
        width: 480,
        height: 640,
        translations: [{ locale: "en", caption: "Sketch", alt: "A sketch" }],
      }),
    ).toEqual({
      id: "i1",
      kind: "process",
      sort: 2,
      variants: { "480": "a/480.webp" },
      width: 480,
      height: 640,
      texts: {
        en: { caption: "Sketch", alt: "A sketch" },
        es: { caption: "", alt: "" },
      },
    });
  });

  it("ignores variants that are not paths", () => {
    const image = toEditorImage({
      id: "i1",
      kind: "main",
      sort: 0,
      variants: { "480": 5, "960": "ok.webp" },
      width: null,
      height: null,
      translations: [],
    });
    expect(image.variants).toEqual({ "960": "ok.webp" });
  });
});

describe("slugsAfterSave", () => {
  const stored = { en: "frog", es: "frog" };

  it("keeps the English-slug placeholder of an unstarted Spanish row hidden", () => {
    expect(
      slugsAfterSave(
        { sharedSlug: false, es: { ...emptyArtworkForm().es } },
        stored,
      ),
    ).toEqual({ en: "frog", es: "" });
  });

  it("shows the stored slugs once Spanish has text or the slug is shared", () => {
    expect(
      slugsAfterSave(
        { sharedSlug: false, es: { ...es, slug: "" } },
        { en: "frog", es: "rana" },
      ),
    ).toEqual({ en: "frog", es: "rana" });
    expect(
      slugsAfterSave(
        { sharedSlug: true, es: { ...emptyArtworkForm().es } },
        stored,
      ),
    ).toEqual(stored);
    expect(
      slugsAfterSave({ sharedSlug: false, es: { ...es, slug: "x" } }, stored),
    ).toEqual(stored);
  });
});
