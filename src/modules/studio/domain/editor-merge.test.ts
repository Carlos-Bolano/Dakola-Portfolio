import { describe, expect, it } from "vitest";
import type { EditorImage } from "./editor-model";
import { mergeImageTexts } from "./editor-model";

function image(id: string, caption = "", sort = 0): EditorImage {
  return {
    id,
    kind: "process",
    sort,
    variants: {},
    width: null,
    height: null,
    texts: {
      en: { caption, alt: "" },
      es: { caption: "", alt: "" },
    },
  };
}

describe("mergeImageTexts", () => {
  it("takes the order and files from the server but keeps unsaved texts", () => {
    const current = [image("a", "typed A", 0), image("b", "typed B", 1)];
    const fresh = [image("b", "stored B", 0), image("a", "stored A", 1)];
    const merged = mergeImageTexts(current, fresh);
    expect(merged.map((m) => m.id)).toEqual(["b", "a"]);
    expect(merged.map((m) => m.texts.en.caption)).toEqual([
      "typed B",
      "typed A",
    ]);
  });

  it("uses the stored texts of images the form has not seen yet", () => {
    const merged = mergeImageTexts([], [image("n", "stored")]);
    expect(merged[0]?.texts.en.caption).toBe("stored");
  });

  it("drops images that no longer exist", () => {
    expect(mergeImageTexts([image("gone")], [])).toEqual([]);
  });
});
