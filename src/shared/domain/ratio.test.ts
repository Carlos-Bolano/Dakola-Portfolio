import { describe, expect, it } from "vitest";
import { ratioFromDimensions } from "./ratio";

describe("ratioFromDimensions", () => {
  it.each([
    [900, 1200, "3/4"],
    [1000, 1000, "1/1"],
    [1200, 900, "4/3"],
    [800, 1200, "2/3"],
  ] as const)("maps %ix%i to %s", (w, h, expected) => {
    expect(ratioFromDimensions(w, h)).toBe(expected);
  });

  it("picks the nearest ratio for off-grid sizes", () => {
    expect(ratioFromDimensions(1990, 1500)).toBe("4/3");
    expect(ratioFromDimensions(1010, 990)).toBe("1/1");
  });

  it("returns null when dimensions are missing or invalid", () => {
    expect(ratioFromDimensions(null, 100)).toBeNull();
    expect(ratioFromDimensions(100, null)).toBeNull();
    expect(ratioFromDimensions(0, 100)).toBeNull();
    expect(ratioFromDimensions(100, -5)).toBeNull();
  });
});
