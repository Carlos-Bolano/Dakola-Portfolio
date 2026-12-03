import { describe, expect, it } from "vitest";
import {
  parseSketchOriginalPath,
  planSketchVariants,
  sketchOriginalPath,
} from "./sketch-media";

const SKETCH = "5e000000-0000-4000-8000-0000000000aa";
const IMAGE = "5e000000-0000-4000-8000-0000000000bb";

describe("sketch paths", () => {
  it("keeps originals under sketches/<id>/<image>/", () => {
    expect(sketchOriginalPath(SKETCH, IMAGE, "png")).toBe(
      `sketches/${SKETCH}/${IMAGE}/original.png`,
    );
  });

  it("parses its own paths and nothing else", () => {
    expect(
      parseSketchOriginalPath(`sketches/${SKETCH}/${IMAGE}/original.jpg`),
    ).toEqual({ sketchId: SKETCH, imageId: IMAGE, extension: "jpg" });
    expect(
      parseSketchOriginalPath(`artworks/${SKETCH}/${IMAGE}/original.jpg`),
    ).toBeNull();
    expect(
      parseSketchOriginalPath(`sketches/${SKETCH}/../${IMAGE}/original.jpg`),
    ).toBeNull();
    expect(
      parseSketchOriginalPath(`sketches/${SKETCH}/${IMAGE}/x.gif`),
    ).toBeNull();
  });
});

describe("planSketchVariants", () => {
  it("makes webp variants in the public bucket without upscaling", () => {
    const plan = planSketchVariants(SKETCH, IMAGE, 1000, 750);
    expect(plan.map((v) => v.width)).toEqual([480, 960]);
    expect(plan[0]?.path).toBe(`sketches/${SKETCH}/${IMAGE}/480.webp`);
    expect(plan[1]?.height).toBe(720);
  });

  it("makes one variant at the source size for a tiny image", () => {
    expect(
      planSketchVariants(SKETCH, IMAGE, 300, 200).map((v) => v.width),
    ).toEqual([300]);
  });
});
