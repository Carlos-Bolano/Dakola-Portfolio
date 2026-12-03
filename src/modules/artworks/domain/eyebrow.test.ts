import { describe, expect, it } from "vitest";
import { formatEyebrow } from "./eyebrow";

describe("formatEyebrow", () => {
  it("joins plate, year and localized category", () => {
    expect(
      formatEyebrow({
        plateNo: 14,
        year: 2025,
        category: "Diseño de personajes",
      }),
    ).toBe("Nº 014 · 2025 / Diseño de personajes");
  });

  it("omits what is missing", () => {
    expect(formatEyebrow({ plateNo: 14, year: null, category: "" })).toBe(
      "Nº 014",
    );
    expect(formatEyebrow({ plateNo: 3, year: 2024, category: null })).toBe(
      "Nº 003 · 2024",
    );
  });
});
