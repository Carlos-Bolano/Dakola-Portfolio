import { describe, expect, it } from "vitest";
import {
  ORIGINAL_MAX_BYTES,
  VARIANT_WIDTHS,
  originalPath,
  parseOriginalPath,
  planVariants,
  planWallpapers,
  validateUpload,
  variantsRecord,
} from "./media-pipeline";

const ARTWORK = "a0000000-0000-4000-8000-000000000001";
const IMAGE = "b0000000-0000-4000-8000-000000000002";

describe("validateUpload", () => {
  it("accepts jpeg, png, webp and tiff within the size limit", () => {
    expect(validateUpload({ contentType: "image/jpeg", size: 1000 })).toEqual({
      ok: true,
      extension: "jpg",
    });
    expect(validateUpload({ contentType: "image/png", size: 1000 })).toEqual({
      ok: true,
      extension: "png",
    });
    expect(validateUpload({ contentType: "image/webp", size: 1 })).toEqual({
      ok: true,
      extension: "webp",
    });
    expect(
      validateUpload({ contentType: "image/tiff", size: ORIGINAL_MAX_BYTES }),
    ).toEqual({ ok: true, extension: "tiff" });
  });

  it("refuses other types, empty files and files over the limit", () => {
    expect(validateUpload({ contentType: "image/gif", size: 10 })).toEqual({
      ok: false,
      reason: "type",
    });
    expect(
      validateUpload({ contentType: "application/pdf", size: 10 }),
    ).toEqual({ ok: false, reason: "type" });
    expect(validateUpload({ contentType: "image/png", size: 0 })).toEqual({
      ok: false,
      reason: "empty",
    });
    expect(
      validateUpload({
        contentType: "image/png",
        size: ORIGINAL_MAX_BYTES + 1,
      }),
    ).toEqual({ ok: false, reason: "size" });
    expect(validateUpload({ contentType: "image/png", size: NaN })).toEqual({
      ok: false,
      reason: "empty",
    });
  });
});

describe("original paths", () => {
  it("builds a private path scoped to the artwork and image", () => {
    expect(originalPath(ARTWORK, IMAGE, "png")).toBe(
      `artworks/${ARTWORK}/${IMAGE}/original.png`,
    );
  });

  it("parses only paths of that exact shape", () => {
    expect(
      parseOriginalPath(`artworks/${ARTWORK}/${IMAGE}/original.jpg`),
    ).toEqual({ artworkId: ARTWORK, imageId: IMAGE, extension: "jpg" });
    for (const bad of [
      "",
      `artworks/${ARTWORK}/${IMAGE}/original.exe`,
      `artworks/${ARTWORK}/${IMAGE}/../x/original.png`,
      `other/${ARTWORK}/${IMAGE}/original.png`,
      `artworks/not-a-uuid/${IMAGE}/original.png`,
      `artworks/${ARTWORK}/${IMAGE}/original.png/extra`,
    ]) {
      expect(parseOriginalPath(bad)).toBeNull();
    }
  });
});

describe("planVariants", () => {
  it("makes every preset width the source can supply, never upscaling", () => {
    expect(VARIANT_WIDTHS).toEqual([480, 960, 1600, 2400]);
    const plan = planVariants(ARTWORK, IMAGE, 3000, 4000);
    expect(plan.map((v) => v.width)).toEqual([480, 960, 1600, 2400]);
    expect(plan.map((v) => v.height)).toEqual([640, 1280, 2133, 3200]);
    expect(plan[0]?.path).toBe(`artworks/${ARTWORK}/${IMAGE}/480.webp`);

    expect(
      planVariants(ARTWORK, IMAGE, 1000, 1000).map((v) => v.width),
    ).toEqual([480, 960]);
  });

  it("keeps one variant at the source size when the source is small", () => {
    expect(planVariants(ARTWORK, IMAGE, 300, 200)).toEqual([
      {
        width: 300,
        height: 200,
        path: `artworks/${ARTWORK}/${IMAGE}/300.webp`,
      },
    ]);
  });

  it("returns nothing for an unusable size", () => {
    expect(planVariants(ARTWORK, IMAGE, 0, 100)).toEqual([]);
    expect(planVariants(ARTWORK, IMAGE, 100, 0)).toEqual([]);
  });
});

describe("variantsRecord", () => {
  it("maps width to path and reports the largest variant size", () => {
    const plan = planVariants(ARTWORK, IMAGE, 1000, 500);
    expect(variantsRecord(plan)).toEqual({
      variants: {
        "480": `artworks/${ARTWORK}/${IMAGE}/480.webp`,
        "960": `artworks/${ARTWORK}/${IMAGE}/960.webp`,
      },
      width: 960,
      height: 480,
    });
  });
});

describe("planWallpapers", () => {
  it("plans phone, desktop and print files in the public bucket", () => {
    const plan = planWallpapers(ARTWORK);
    expect(plan.map((p) => p.kind)).toEqual(["phone", "desktop", "print"]);
    const [phone, desktop, print] = plan;
    expect(phone).toMatchObject({
      width: 1170,
      height: 2532,
      fit: "cover",
      path: `artworks/${ARTWORK}/downloads/phone.jpg`,
    });
    expect(desktop).toMatchObject({ width: 2560, height: 1440, fit: "cover" });
    expect(print).toMatchObject({ fit: "inside", quality: 95 });
    expect(print?.width).toBeGreaterThanOrEqual(4000);
    for (const p of plan) expect(p.path).not.toContain("original");
  });
});
