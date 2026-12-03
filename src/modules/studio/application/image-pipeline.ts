import type { ImageKind } from "@/modules/artworks/domain/artwork";
import { ratioFromDimensions } from "@/shared/domain/ratio";
import { buildDeletePlan } from "../domain/delete-plan";
import {
  originalPath,
  parseOriginalPath,
  planVariants,
  planWallpapers,
  validateUpload,
  variantsRecord,
  type UploadRefusal,
} from "../domain/media-pipeline";
import { orderToSort } from "../domain/reorder";
import type {
  ImageProcessor,
  ImageStore,
  MediaStore,
  OriginalStore,
  UploadSigner,
} from "./ports";

export interface PipelineDeps {
  readonly images: ImageStore;
  readonly originals: OriginalStore;
  readonly media: MediaStore;
  readonly processor: ImageProcessor;
}

// --- Step 1: a signed URL for the browser's direct upload --------------------

export type RequestUploadResult =
  | {
      readonly ok: true;
      readonly imageId: string;
      readonly path: string;
      readonly token: string;
    }
  | {
      readonly ok: false;
      readonly reason: UploadRefusal | "notFound" | "failed";
    };

/**
 * Validates the file's type and size and returns a one-time signed upload
 * target in the private `originals` bucket. The bytes never pass through the
 * server (Vercel caps request bodies at about 4.5 MB).
 */
export async function requestImageUpload(
  deps: {
    readonly images: Pick<ImageStore, "artworkExists">;
    readonly signer: UploadSigner;
    readonly newId: () => string;
  },
  input: { artworkId: string; contentType: string; size: number },
): Promise<RequestUploadResult> {
  const check = validateUpload(input);
  if (!check.ok) return { ok: false, reason: check.reason };
  if (!(await deps.images.artworkExists(input.artworkId))) {
    return { ok: false, reason: "notFound" };
  }
  const imageId = deps.newId();
  const path = originalPath(input.artworkId, imageId, check.extension);
  const signed = await deps.signer.sign(path);
  if (!signed) return { ok: false, reason: "failed" };
  return { ok: true, imageId, path, token: signed.token };
}

// --- Step 2: derivatives after the upload ------------------------------------

export type FinalizeResult =
  | { readonly ok: true; readonly imageId: string }
  | {
      readonly ok: false;
      readonly reason:
        "invalidPath" | "notFound" | "missing" | "unreadable" | "failed";
    };

/** Writes the wallpapers and print file for an artwork from its main original. */
async function writeDownloads(
  deps: PipelineDeps,
  artworkId: string,
  bytes: Uint8Array,
): Promise<void> {
  const plan = planWallpapers(artworkId);
  const written: string[] = [];
  try {
    for (const item of plan) {
      const file = await deps.processor.wallpaper(bytes, item);
      await deps.media.upload(item.path, file, "image/jpeg");
      written.push(item.path);
    }
    await deps.images.upsertDownloads(
      artworkId,
      plan.map((item) => ({ kind: item.kind, path: item.path })),
    );
  } catch (error) {
    await deps.media.remove(written).catch(() => undefined);
    throw error;
  }
}

/** Removes every download row of an artwork and its files. */
async function clearDownloads(
  deps: PipelineDeps,
  artworkId: string,
): Promise<void> {
  const rows = await deps.images.listDownloads(artworkId);
  if (rows.length === 0) return;
  await deps.images.deleteDownloads(artworkId);
  await deps.media.remove(rows.map((row) => row.path)).catch(() => undefined);
}

/**
 * Reads the uploaded original, writes the webp variants to the public bucket
 * and records the image. A new main image replaces the old one (row and files),
 * sets the artwork's ratio and, when downloads are on, regenerates the
 * wallpapers. The original stays in the private bucket.
 */
export async function finalizeImageUpload(
  deps: PipelineDeps,
  input: { artworkId: string; kind: ImageKind; path: string },
): Promise<FinalizeResult> {
  const parsed = parseOriginalPath(input.path);
  if (!parsed || parsed.artworkId !== input.artworkId.toLowerCase()) {
    return { ok: false, reason: "invalidPath" };
  }
  const { artworkId, imageId } = parsed;
  if (!(await deps.images.artworkExists(artworkId))) {
    return { ok: false, reason: "notFound" };
  }

  const bytes = await deps.originals.download(input.path);
  if (!bytes) return { ok: false, reason: "missing" };

  const size = await deps.processor.inspect(bytes);
  if (!size) {
    await deps.originals.remove([input.path]).catch(() => undefined);
    return { ok: false, reason: "unreadable" };
  }

  const plan = planVariants(artworkId, imageId, size.width, size.height);
  const uploaded: string[] = [];
  try {
    for (const variant of plan) {
      const webp = await deps.processor.webp(bytes, variant.width);
      await deps.media.upload(variant.path, webp, "image/webp");
      uploaded.push(variant.path);
    }

    const existing = await deps.images.listImages(artworkId);
    const sameKind = existing.filter((image) => image.kind === input.kind);
    const sort =
      input.kind === "main"
        ? 0
        : sameKind.reduce((max, image) => Math.max(max, image.sort), -1) + 1;
    const record = variantsRecord(plan);
    await deps.images.insertImage({
      id: imageId,
      artworkId,
      kind: input.kind,
      sort,
      originalPath: input.path,
      variants: record.variants,
      width: record.width,
      height: record.height,
    });

    if (input.kind === "main") {
      for (const old of sameKind) {
        await removeImageRecord(deps, old);
      }
      await deps.images.setRatio(
        artworkId,
        ratioFromDimensions(record.width, record.height) ?? "3/4",
      );
      await clearDownloads(deps, artworkId);
      if (await deps.images.downloadsEnabled(artworkId)) {
        await writeDownloads(deps, artworkId, bytes);
      }
    }
  } catch {
    await deps.media.remove(uploaded).catch(() => undefined);
    await deps.images.deleteImage(imageId).catch(() => undefined);
    return { ok: false, reason: "failed" };
  }
  return { ok: true, imageId };
}

// --- Remove, reorder, downloads ----------------------------------------------

async function removeImageRecord(
  deps: PipelineDeps,
  image: {
    id: string;
    originalPath: string | null;
    variants: Readonly<Record<string, string>>;
  },
): Promise<boolean> {
  const plan = buildDeletePlan({
    images: [{ original_path: image.originalPath, variants: image.variants }],
    downloads: [],
  });
  const deleted = await deps.images.deleteImage(image.id);
  if (!deleted) return false;
  // The row goes first: a failed file cleanup leaves orphans, never a broken page.
  await deps.media.remove(plan.media).catch(() => undefined);
  await deps.originals.remove(plan.originals).catch(() => undefined);
  return true;
}

export type RemoveImageResult =
  { readonly ok: true } | { readonly ok: false; readonly reason: "notFound" };

/** Deletes one image of an artwork with its files (and the downloads, for the main image). */
export async function removeImage(
  deps: PipelineDeps,
  input: { artworkId: string; imageId: string },
): Promise<RemoveImageResult> {
  const images = await deps.images.listImages(input.artworkId);
  const image = images.find((item) => item.id === input.imageId);
  if (!image) return { ok: false, reason: "notFound" };
  if (!(await removeImageRecord(deps, image))) {
    return { ok: false, reason: "notFound" };
  }
  if (image.kind === "main") await clearDownloads(deps, input.artworkId);
  return { ok: true };
}

export type ReorderResult =
  { readonly ok: true } | { readonly ok: false; readonly reason: "invalid" };

/** Persists the order of one kind of image; `ids` must be exactly the current ones. */
export async function reorderImages(
  deps: Pick<PipelineDeps, "images">,
  input: { artworkId: string; kind: ImageKind; ids: readonly string[] },
): Promise<ReorderResult> {
  const current = (await deps.images.listImages(input.artworkId))
    .filter((image) => image.kind === input.kind)
    .map((image) => image.id);
  const sameSet =
    input.ids.length === current.length &&
    new Set(input.ids).size === input.ids.length &&
    input.ids.every((id) => current.includes(id));
  if (!sameSet) return { ok: false, reason: "invalid" };
  await deps.images.setSort(orderToSort(input.ids));
  return { ok: true };
}

/**
 * When downloads are enabled and the files are missing, makes them from the
 * main image's original. Safe to call on every save.
 */
export async function ensureDownloads(
  deps: PipelineDeps,
  artworkId: string,
): Promise<{ ok: true; made: boolean } | { ok: false }> {
  if (!(await deps.images.downloadsEnabled(artworkId))) {
    return { ok: true, made: false };
  }
  const present = new Set(
    (await deps.images.listDownloads(artworkId)).map((row) => row.kind),
  );
  if (planWallpapers(artworkId).every((item) => present.has(item.kind))) {
    return { ok: true, made: false };
  }
  const main = (await deps.images.listImages(artworkId)).find(
    (image) => image.kind === "main" && image.originalPath,
  );
  if (!main?.originalPath) return { ok: true, made: false };
  const bytes = await deps.originals.download(main.originalPath);
  if (!bytes) return { ok: true, made: false };
  try {
    await writeDownloads(deps, artworkId, bytes);
  } catch {
    return { ok: false };
  }
  return { ok: true, made: true };
}
