import { describe, expect, it } from "vitest";
import { isArtworkLocaleComplete } from "./completeness";

describe("isArtworkLocaleComplete", () => {
  const full = { title: "T", description: "D", story: "S" };

  it("is complete with title, description and story", () => {
    expect(isArtworkLocaleComplete(full)).toBe(true);
  });

  it.each(["title", "description", "story"] as const)(
    "is incomplete without %s",
    (field) => {
      expect(isArtworkLocaleComplete({ ...full, [field]: "  " })).toBe(false);
    },
  );

  it("is incomplete when the translation is missing", () => {
    expect(isArtworkLocaleComplete(undefined)).toBe(false);
  });
});
