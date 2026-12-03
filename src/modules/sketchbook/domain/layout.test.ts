import { describe, expect, it } from "vitest";
import { sketchLayout } from "./layout";

describe("sketchLayout", () => {
  it("follows the design's widths and drops for the first sketches", () => {
    expect(sketchLayout(0)).toEqual({ width: 240, offset: 0 });
    expect(sketchLayout(1)).toEqual({ width: 200, offset: 40 });
    expect(sketchLayout(2)).toEqual({ width: 280, offset: 8 });
    expect(sketchLayout(8)).toEqual({ width: 180, offset: 64 });
  });

  it("cycles for sketches beyond the designed nine", () => {
    expect(sketchLayout(9)).toEqual(sketchLayout(0));
    expect(sketchLayout(10)).toEqual(sketchLayout(1));
    expect(sketchLayout(27)).toEqual(sketchLayout(0));
  });
});
