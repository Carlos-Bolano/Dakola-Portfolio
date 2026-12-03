import { ratioFromDimensions } from "@/shared/domain/ratio";
import type { Room } from "@/shared/design-system/rooms";
import { buildDeletePlan } from "../domain/delete-plan";
import {
  validateUpload,
  variantsRecord,
  type UploadRefusal,
} from "../domain/media-pipeline";
import { orderToSort, sameIdSet } from "../domain/reorder";
import {
  validateSketchForm,
  validateSketchTexts,
  type SketchErrors,
} from "../domain/sketch-form";
import {
  parseSketchOriginalPath,
  planSketchVariants,
  sketchOriginalPath,
} from "../domain/sketch-media";
import type { SketchStore } from "./admin-ports";
import type {
  ImageProcessor,
  MediaStore,
  OriginalStore,
  UploadSigner,
} from "./ports";

// --- Step 1: a signed URL for the browser's direct upload --------------------

export type RequestSketchUploadResult =
  | {
      readonly ok: true;
      readonly sketchId: string;
      readonly imageId: string;
      readonly path: string;
      readonly token: string;
    }
  | { readonly ok: false; readonly reason: UploadRefusal | "failed" };

/**
 * Validates the file's type and size and returns a one-time signed upload
 * target for the new sketch's original (private bucket). The sketch row is
 * only created after the upload, in `finalizeSketchUpload`.
 */
export async function requestSketchUpload(
  deps: { readonly signer: UploadSigner; readonly newId: () => string },
  input: { contentType: string; size: number },
): Promise<RequestSketchUploadResult> {
  const check = validateUpload(input);
  if (!check.ok) return { ok: false, reason: check.reason };
  const sketchId = deps.newId();
  const imageId = deps.newId();
  const path = sketchOriginalPath(sketchId, imageId, check.extension);
  const signed = await deps.signer.sign(path);
  if (!signed) return { ok: false, reason: "failed" };
  return { ok: true, sketchId, imageId, path, token: signed.token };
}

// --- Step 2: derivatives and the sketch itself --------------------------------

export interface SketchPipelineDeps {
  readonly sketches: SketchStore;
  readonly originals: OriginalStore;
  readonly media: MediaStore;
  readonly processor: ImageProcessor;
}

export type FinalizeSketchResult =
  | { readonly ok: true; readonly sketchId: string }
  | {
      readonly ok: false;
      readonly reason: "invalid";
      readonly errors: SketchErrors;
    }
  | {
      readonly ok: false;
      readonly reason: "invalidPath" | "missing" | "unreadable" | "failed";
    };

/**
 * Reads the uploaded original, writes the webp variants to the public bucket
 * and creates the sketch (published, rotating room color, ratio from the
 * picture) with its captions. Alt text defaults to the caption. The original
 * stays in the private bucket.
 */
export async function finalizeSketchUpload(
  deps: SketchPipelineDeps & { readonly roomFor: (position: number) => Room },
  input: { path: string; texts: unknown },
): Promise<FinalizeSketchResult> {
  const parsed = parseSketchOriginalPath(input.path);
  if (!parsed) return { ok: false, reason: "invalidPath" };
  const texts = validateSketchTexts(input.texts);
  if (!texts.ok) return { ok: false, reason: "invalid", errors: texts.errors };
  if (texts.value.en.caption === "" && texts.value.es.caption === "") {
    return {
      ok: false,
      reason: "invalid",
      errors: { "en.caption": "required" },
    };
  }
  const { sketchId, imageId } = parsed;
  if (await deps.sketches.exists(sketchId)) {
    return { ok: false, reason: "invalidPath" };
  }

  const bytes = await deps.originals.download(input.path);
  if (!bytes) return { ok: false, reason: "missing" };
  const size = await deps.processor.inspect(bytes);
  if (!size) {
    await deps.originals.remove([input.path]).catch(() => undefined);
    return { ok: false, reason: "unreadable" };
  }

  const plan = planSketchVariants(sketchId, imageId, size.width, size.height);
  const uploaded: string[] = [];
  try {
    for (const variant of plan) {
      const webp = await deps.processor.webp(bytes, variant.width);
      await deps.media.upload(variant.path, webp, "image/webp");
      uploaded.push(variant.path);
    }
    const record = variantsRecord(plan);
    const sort = await deps.sketches.nextSort();
    await deps.sketches.create({
      id: sketchId,
      ratio: ratioFromDimensions(record.width, record.height) ?? "4/3",
      room: deps.roomFor(sort + 1),
      sort,
      published: true,
      texts: {
        en: {
          caption: texts.value.en.caption,
          alt: texts.value.en.alt || texts.value.en.caption,
        },
        es: {
          caption: texts.value.es.caption,
          alt: texts.value.es.alt || texts.value.es.caption,
        },
      },
      image: {
        id: imageId,
        originalPath: input.path,
        variants: record.variants,
        width: record.width,
        height: record.height,
      },
    });
  } catch {
    await deps.media.remove(uploaded).catch(() => undefined);
    return { ok: false, reason: "failed" };
  }
  return { ok: true, sketchId };
}

// --- Edit, reorder, remove ----------------------------------------------------

export type SaveSketchResult =
  | { readonly ok: true }
  | {
      readonly ok: false;
      readonly kind: "invalid";
      readonly errors: SketchErrors;
    }
  | { readonly ok: false; readonly kind: "notFound" };

/** Validates and stores the edit form of one sketch (rotation is never edited). */
export async function saveSketch(
  store: SketchStore,
  input: { id: string; form: unknown },
): Promise<SaveSketchResult> {
  const parsed = validateSketchForm(input.form);
  if (!parsed.ok) return { ok: false, kind: "invalid", errors: parsed.errors };
  if (!(await store.update(input.id, parsed.value))) {
    return { ok: false, kind: "notFound" };
  }
  return { ok: true };
}

export type ReorderSketchesResult =
  { readonly ok: true } | { readonly ok: false; readonly reason: "invalid" };

/** Persists the order of every sketch; `ids` must be exactly the current ones. */
export async function reorderSketches(
  store: SketchStore,
  ids: readonly string[],
): Promise<ReorderSketchesResult> {
  if (!sameIdSet(await store.listIds(), ids)) {
    return { ok: false, reason: "invalid" };
  }
  await store.setSort(orderToSort(ids));
  return { ok: true };
}

export type RemoveSketchResult =
  { readonly ok: true } | { readonly ok: false; readonly reason: "notFound" };

/**
 * Deletes a sketch (translations and image rows cascade) and then its files.
 * The row goes first: a failed file cleanup leaves orphans, never a broken page.
 */
export async function removeSketch(
  deps: SketchPipelineDeps,
  id: string,
): Promise<RemoveSketchResult> {
  if (!(await deps.sketches.exists(id))) {
    return { ok: false, reason: "notFound" };
  }
  const plan = buildDeletePlan({
    images: await deps.sketches.imagesOf(id),
    downloads: [],
  });
  if (!(await deps.sketches.remove(id))) {
    return { ok: false, reason: "notFound" };
  }
  await deps.media.remove(plan.media).catch(() => undefined);
  await deps.originals.remove(plan.originals).catch(() => undefined);
  return { ok: true };
}
