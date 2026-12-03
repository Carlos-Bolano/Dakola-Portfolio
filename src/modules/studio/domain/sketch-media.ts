import {
  VARIANT_WIDTHS,
  type OriginalExtension,
  type VariantPlan,
} from "./media-pipeline";

/**
 * Where a sketch's files go. Same buckets and derivative widths as artworks
 * (`media-pipeline.ts`), under `sketches/<sketch>/<image>/` instead of
 * `artworks/...`. Pure plan: no storage, no image library.
 */

/** Private `originals` bucket: one folder per image, scoped to its sketch. */
export function sketchOriginalPath(
  sketchId: string,
  imageId: string,
  extension: OriginalExtension,
): string {
  return `sketches/${sketchId}/${imageId}/original.${extension}`;
}

const UUID_PART =
  "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const SKETCH_ORIGINAL_PATH = new RegExp(
  `^sketches/(${UUID_PART})/(${UUID_PART})/original\\.(jpg|png|webp|tiff)$`,
  "i",
);

/** The ids inside a sketch original's path, or null when it has any other shape. */
export function parseSketchOriginalPath(path: string): {
  sketchId: string;
  imageId: string;
  extension: OriginalExtension;
} | null {
  const match = SKETCH_ORIGINAL_PATH.exec(path);
  if (!match) return null;
  return {
    sketchId: (match[1] as string).toLowerCase(),
    imageId: (match[2] as string).toLowerCase(),
    extension: (match[3] as string).toLowerCase() as OriginalExtension,
  };
}

/**
 * The webp derivatives of a sketch. Never upscales: only preset widths the
 * source can supply, or one variant at the source size when it is smaller than
 * the smallest preset.
 */
export function planSketchVariants(
  sketchId: string,
  imageId: string,
  sourceWidth: number,
  sourceHeight: number,
): VariantPlan[] {
  if (!(sourceWidth > 0) || !(sourceHeight > 0)) return [];
  const widths = VARIANT_WIDTHS.filter((w) => w <= sourceWidth);
  const chosen: number[] = widths.length > 0 ? widths : [sourceWidth];
  return chosen.map((width) => ({
    width,
    height: Math.round((width * sourceHeight) / sourceWidth),
    path: `sketches/${sketchId}/${imageId}/${width}.webp`,
  }));
}
