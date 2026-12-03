import type { DownloadKind } from "@/modules/artworks/domain/artwork";

/**
 * What the media pipeline produces and where it goes. Pure plan: no storage,
 * no image library. The originals bucket is private and never referenced by a
 * public page; everything public lives in the `media` bucket.
 */

/** Largest original accepted (the browser uploads it straight to storage). */
export const ORIGINAL_MAX_BYTES = 30 * 1024 * 1024;

const UPLOAD_TYPES = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/tiff": "tiff",
} as const;

export type OriginalExtension =
  (typeof UPLOAD_TYPES)[keyof typeof UPLOAD_TYPES];

export const UPLOAD_ACCEPT = Object.keys(UPLOAD_TYPES).join(",");

export type UploadRefusal = "type" | "size" | "empty";

export function validateUpload(file: {
  contentType: string;
  size: number;
}):
  | { ok: true; extension: OriginalExtension }
  | { ok: false; reason: UploadRefusal } {
  const extension = (UPLOAD_TYPES as Record<string, OriginalExtension>)[
    file.contentType
  ];
  if (!extension) return { ok: false, reason: "type" };
  if (!Number.isFinite(file.size) || file.size <= 0) {
    return { ok: false, reason: "empty" };
  }
  if (file.size > ORIGINAL_MAX_BYTES) return { ok: false, reason: "size" };
  return { ok: true, extension };
}

/** Private `originals` bucket: one folder per image, scoped to its artwork. */
export function originalPath(
  artworkId: string,
  imageId: string,
  extension: OriginalExtension,
): string {
  return `artworks/${artworkId}/${imageId}/original.${extension}`;
}

const UUID_PART =
  "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const ORIGINAL_PATH = new RegExp(
  `^artworks/(${UUID_PART})/(${UUID_PART})/original\\.(jpg|png|webp|tiff)$`,
  "i",
);

/** The ids inside an original's path, or null when the path has any other shape. */
export function parseOriginalPath(
  path: string,
): { artworkId: string; imageId: string; extension: OriginalExtension } | null {
  const match = ORIGINAL_PATH.exec(path);
  if (!match) return null;
  return {
    artworkId: (match[1] as string).toLowerCase(),
    imageId: (match[2] as string).toLowerCase(),
    extension: (match[3] as string).toLowerCase() as OriginalExtension,
  };
}

/** Widths of the responsive derivatives (the `ArtworkImage` variants contract). */
export const VARIANT_WIDTHS = [480, 960, 1600, 2400] as const;

export interface VariantPlan {
  readonly width: number;
  readonly height: number;
  /** Path in the public `media` bucket. */
  readonly path: string;
}

/**
 * The webp derivatives to produce for a source of this size. Never upscales:
 * only preset widths the source can supply, or one variant at the source size
 * when it is smaller than the smallest preset.
 */
export function planVariants(
  artworkId: string,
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
    path: `artworks/${artworkId}/${imageId}/${width}.webp`,
  }));
}

/** The `images` columns for a plan: variants jsonb plus the largest variant's size. */
export function variantsRecord(plan: readonly VariantPlan[]): {
  variants: Record<string, string>;
  width: number;
  height: number;
} {
  const variants: Record<string, string> = {};
  for (const v of plan) variants[String(v.width)] = v.path;
  const largest = plan[plan.length - 1];
  return {
    variants,
    width: largest?.width ?? 0,
    height: largest?.height ?? 0,
  };
}

export interface WallpaperPlan {
  readonly kind: DownloadKind;
  /** Path in the public `media` bucket. */
  readonly path: string;
  readonly width: number;
  readonly height: number;
  /** `cover` crops to exactly width x height; `inside` only shrinks to fit. */
  readonly fit: "cover" | "inside";
  readonly quality: number;
}

/** Download files made from the main image: two wallpapers and a print file. */
export function planWallpapers(artworkId: string): WallpaperPlan[] {
  const path = (kind: DownloadKind) =>
    `artworks/${artworkId}/downloads/${kind}.jpg`;
  return [
    {
      kind: "phone",
      path: path("phone"),
      width: 1170,
      height: 2532,
      fit: "cover",
      quality: 88,
    },
    {
      kind: "desktop",
      path: path("desktop"),
      width: 2560,
      height: 1440,
      fit: "cover",
      quality: 88,
    },
    {
      kind: "print",
      path: path("print"),
      width: 6000,
      height: 6000,
      fit: "inside",
      quality: 95,
    },
  ];
}
