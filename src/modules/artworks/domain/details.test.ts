import { describe, expect, it } from "vitest";
import { buildDetailRows } from "./details";

describe("buildDetailRows", () => {
  const all = {
    year: 2025,
    medium: "Gouache",
    tools: "Brushes",
    dimensions: "21 × 29.7 cm",
    collection: "Creatures with Hats",
    category: "Character design",
  };

  it("lists every field in the design order", () => {
    expect(buildDetailRows(all).map((r) => r.key)).toEqual([
      "year",
      "medium",
      "tools",
      "dimensions",
      "collection",
      "category",
    ]);
  });

  it("stringifies the year and keeps values as given", () => {
    expect(buildDetailRows(all)[0]).toEqual({ key: "year", value: "2025" });
  });

  it("omits null, undefined and blank fields", () => {
    const rows = buildDetailRows({
      year: null,
      medium: "  ",
      tools: undefined,
      dimensions: "A4",
      collection: "",
      category: null,
    });
    expect(rows).toEqual([{ key: "dimensions", value: "A4" }]);
  });

  it("marks rows whose text was borrowed from another language", () => {
    const rows = buildDetailRows(
      { year: 2025, medium: "Gouache", tools: "Brushes" },
      { medium: "en" },
    );
    expect(rows).toEqual([
      { key: "year", value: "2025" },
      { key: "medium", value: "Gouache", lang: "en" },
      { key: "tools", value: "Brushes" },
    ]);
  });

  it("returns no rows when everything is empty", () => {
    expect(buildDetailRows({})).toEqual([]);
  });
});
