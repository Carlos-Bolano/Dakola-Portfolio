import { describe, expect, it } from "vitest";
import { toSketchRecord } from "./supabase-sketch-repository";

const base = {
  id: "s1",
  ratio: "4/3" as const,
  room: "sage" as const,
  sort: 1,
  published: true,
  created_at: "2025-01-01T00:00:00Z",
};

describe("toSketchRecord", () => {
  it("maps a row with translations and image variants", () => {
    const record = toSketchRecord({
      ...base,
      tape: true,
      sketch_translations: [
        { sketch_id: "s1", locale: "en", caption: "Frog", alt: "" },
      ],
      images: [{ variants: { "640": "s/640.webp" } }],
    });
    expect(record.sketch.tape).toBe(true);
    expect(record.translations.en?.caption).toBe("Frog");
    expect(record.variants).toEqual({ "640": "s/640.webp" });
  });

  it("has empty variants when there is no image yet", () => {
    const record = toSketchRecord({
      ...base,
      tape: false,
      sketch_translations: [],
      images: [],
    });
    expect(record.variants).toEqual({});
  });
});
