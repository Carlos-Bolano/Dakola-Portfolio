import { describe, expect, it } from "vitest";
import { validateSketchForm, validateSketchTexts } from "./sketch-form";

const base = {
  ratio: "4/3",
  room: "sage",
  tape: false,
  published: true,
  en: { caption: "Fern study", alt: "A fern" },
  es: { caption: "Estudio de helechos", alt: "" },
};

describe("validateSketchTexts", () => {
  it("trims captions and alt text per language", () => {
    const result = validateSketchTexts({
      en: { caption: " Hi ", alt: " a " },
      es: { caption: "", alt: "" },
    });
    expect(result).toEqual({
      ok: true,
      value: {
        en: { caption: "Hi", alt: "a" },
        es: { caption: "", alt: "" },
      },
    });
  });

  it("flags text that is too long or not text", () => {
    const result = validateSketchTexts({
      en: { caption: "x".repeat(201), alt: "" },
      es: { caption: 3, alt: "" },
    });
    expect(result).toEqual({
      ok: false,
      errors: { "en.caption": "tooLong", "es.caption": "invalid" },
    });
  });
});

describe("validateSketchForm", () => {
  it("accepts a complete form", () => {
    const result = validateSketchForm(base);
    expect(result.ok && result.value.ratio).toBe("4/3");
    expect(result.ok && result.value.published).toBe(true);
  });

  it("rejects an unknown ratio or room and non-boolean flags", () => {
    const result = validateSketchForm({
      ...base,
      ratio: "16/9",
      room: "neon",
      tape: "yes",
    });
    expect(result).toEqual({
      ok: false,
      errors: { ratio: "invalid", room: "invalid", tape: "invalid" },
    });
  });
});
