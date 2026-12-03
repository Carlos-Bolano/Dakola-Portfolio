import { describe, expect, it } from "vitest";
import { validateImageTexts } from "./image-texts";

const ID = "b0000000-0000-4000-8000-000000000002";
const texts = {
  id: ID,
  en: { caption: " Sketch ", alt: "A pencil sketch" },
  es: { caption: "Boceto", alt: "" },
};

describe("validateImageTexts", () => {
  it("accepts an empty list", () => {
    expect(validateImageTexts([])).toEqual({ ok: true, value: [] });
  });

  it("trims caption and alt text per language", () => {
    expect(validateImageTexts([texts])).toEqual({
      ok: true,
      value: [
        {
          id: ID,
          en: { caption: "Sketch", alt: "A pencil sketch" },
          es: { caption: "Boceto", alt: "" },
        },
      ],
    });
  });

  it("refuses anything that is not a list of well-formed entries", () => {
    for (const bad of [
      null,
      {},
      [null],
      [{ ...texts, id: "nope" }],
      [{ ...texts, en: 1 }],
      [{ ...texts, es: { caption: 1, alt: "" } }],
      [{ ...texts, en: { caption: "x".repeat(201), alt: "" } }],
      [{ ...texts, en: { caption: "", alt: "x".repeat(501) } }],
    ]) {
      expect(validateImageTexts(bad)).toEqual({ ok: false });
    }
  });
});
