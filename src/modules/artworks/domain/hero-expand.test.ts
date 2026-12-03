import { describe, expect, it } from "vitest";
import { flipFrom, parseExpand, serializeExpand } from "./hero-expand";

const rect = { left: 40, top: 100, width: 200, height: 300 };

describe("hero expand", () => {
  it("round-trips a fresh click for the same artwork", () => {
    const raw = serializeExpand("a1", rect, 1000);
    expect(parseExpand(raw, "a1", 1500)).toEqual(rect);
  });

  it("ignores another artwork, stale, malformed or missing values", () => {
    const raw = serializeExpand("a1", rect, 1000);
    expect(parseExpand(raw, "a2", 1500)).toBeNull();
    expect(parseExpand(raw, "a1", 1000 + 6000)).toBeNull();
    expect(parseExpand("nonsense", "a1", 1500)).toBeNull();
    expect(parseExpand('{"id":"a1"}', "a1", 1500)).toBeNull();
    expect(parseExpand(null, "a1", 1500)).toBeNull();
  });

  it("rejects empty rects", () => {
    const raw = serializeExpand("a1", { ...rect, width: 0 }, 1000);
    expect(parseExpand(raw, "a1", 1100)).toBeNull();
  });

  it("computes the transform that places the hero on the plate", () => {
    const to = { left: 400, top: 50, width: 400, height: 600 };
    expect(flipFrom(rect, to)).toEqual({
      dx: -360,
      dy: 50,
      sx: 0.5,
      sy: 0.5,
    });
  });
});
