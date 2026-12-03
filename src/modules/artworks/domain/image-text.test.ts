import { describe, expect, it } from "vitest";
import type { ArtworkImage } from "./artwork";
import { resolveImageText } from "./image-text";

const image = (translations: ArtworkImage["translations"]): ArtworkImage => ({
  id: "i",
  kind: "detail",
  sort: 0,
  variants: {},
  width: null,
  height: null,
  translations,
});

describe("resolveImageText", () => {
  const both = image({
    en: { caption: "Blush", alt: "A cheek" },
    es: { caption: "Rubor", alt: "Una mejilla" },
  });

  it("uses the requested language", () => {
    expect(resolveImageText("es", both)).toEqual({
      caption: "Rubor",
      alt: "Una mejilla",
    });
  });

  it("borrows each blank field from the other language", () => {
    const partial = image({
      en: { caption: "Blush", alt: "A cheek" },
      es: { caption: "", alt: "" },
    });
    expect(resolveImageText("es", partial)).toEqual({
      caption: "Blush",
      alt: "A cheek",
    });
  });

  it("falls back to the caption for a missing alt, and to empty strings", () => {
    expect(
      resolveImageText("en", image({ en: { caption: "Blush", alt: "" } })).alt,
    ).toBe("Blush");
    expect(resolveImageText("en", image({}))).toEqual({ caption: "", alt: "" });
  });
});
