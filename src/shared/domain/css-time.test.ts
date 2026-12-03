import { describe, expect, it } from "vitest";
import { parseCssTime } from "./css-time";

describe("parseCssTime", () => {
  it("reads milliseconds and seconds", () => {
    expect(parseCssTime("450ms", 1)).toBe(450);
    expect(parseCssTime(" 0.45s ", 1)).toBe(450);
    expect(parseCssTime("1s", 1)).toBe(1000);
  });

  it("falls back for empty or unusable values", () => {
    expect(parseCssTime("", 450)).toBe(450);
    expect(parseCssTime("fast", 450)).toBe(450);
    expect(parseCssTime("450", 100)).toBe(450);
  });
});
