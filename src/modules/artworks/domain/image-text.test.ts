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
      altLang: "en",
      captionLang: "en",
    });
  });

  it("flags only the language of borrowed text, never own text", () => {
    expect(resolveImageText("es", both).altLang).toBeUndefined();
    const altOnly = image({
      en: { caption: "Blush", alt: "A cheek" },
      es: { caption: "Rubor", alt: "" },
    });
    expect(resolveImageText("es", altOnly)).toMatchObject({
      alt: "A cheek",
      altLang: "en",
    });
    expect(resolveImageText("es", altOnly).captionLang).toBeUndefined();
    // Alt falls back to the caption: its language follows the caption's.
    const captionAlt = image({
      en: { caption: "Blush", alt: "" },
      es: { caption: "", alt: "" },
    });
    expect(resolveImageText("es", captionAlt)).toMatchObject({
      alt: "Blush",
      altLang: "en",
    });
  });

  it("falls back to the caption for a missing alt, and to empty strings", () => {
    expect(
      resolveImageText("en", image({ en: { caption: "Blush", alt: "" } })).alt,
    ).toBe("Blush");
    expect(resolveImageText("en", image({}))).toEqual({ caption: "", alt: "" });
  });
});
