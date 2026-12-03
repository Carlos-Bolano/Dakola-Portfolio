import { describe, expect, it } from "vitest";
import { emptyArtworkForm } from "./artwork-form";
import { toArtworkForm, toEditorImage } from "./editor-model";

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
    // No Spanish text yet: it follows the English slug.
    expect(toArtworkForm(artwork, { en }).sharedSlug).toBe(true);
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
