import "server-only";
import sharp from "sharp";
import type { ImageProcessor } from "../application/ports";

const WEBP_QUALITY = 82;

/** Image decoding and resizing with sharp. EXIF orientation is applied to every output. */
export function createSharpProcessor(): ImageProcessor {
  return {
    async inspect(bytes) {
      try {
        const meta = await sharp(bytes).metadata();
        if (!meta.width || !meta.height) return null;
        // Orientations 5-8 are rotated a quarter turn: width and height swap.
        const turned = (meta.orientation ?? 1) >= 5;
        return turned
          ? { width: meta.height, height: meta.width }
          : { width: meta.width, height: meta.height };
      } catch {
        return null;
      }
    },
    async webp(bytes, width) {
      return sharp(bytes)
        .rotate()
        .resize({ width, withoutEnlargement: true })
        .webp({ quality: WEBP_QUALITY })
        .toBuffer();
    },
    async wallpaper(bytes, spec) {
      return sharp(bytes)
        .rotate()
        .resize({
          width: spec.width,
          height: spec.height,
          fit: spec.fit,
          withoutEnlargement: spec.fit === "inside",
        })
        .jpeg({ quality: spec.quality, mozjpeg: true })
        .toBuffer();
    },
  };
}
