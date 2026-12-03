import { describe, expect, it } from "vitest";
import { chooseOgImagePath } from "./og-source";

describe("chooseOgImagePath", () => {
  it("picks the smallest derivative that covers the card width", () => {
    expect(
      chooseOgImagePath({
        "640": "a/640.webp",
        "1280": "a/1280.webp",
        "1920": "a/1920.webp",
      }),
    ).toBe("a/1280.webp");
  });

  it("falls back to the largest derivative when none is wide enough", () => {
    expect(chooseOgImagePath({ "320": "s.webp", "640": "m.webp" })).toBe(
      "m.webp",
    );
  });

  it("ignores unusable entries and returns null when there is nothing", () => {
    expect(chooseOgImagePath({ big: "x", "800": " " })).toBeNull();
    expect(chooseOgImagePath({})).toBeNull();
    expect(chooseOgImagePath(undefined)).toBeNull();
  });
});
