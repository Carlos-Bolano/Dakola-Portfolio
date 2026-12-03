"use server";

import { redirect } from "next/navigation";
import { revalidatePath, updateTag } from "next/cache";
import {
  ensureDownloads,
  finalizeImageUpload,
  removeImage,
  reorderImages,
  requestImageUpload,
  type PipelineDeps,
} from "../application/image-pipeline";
import {
  saveArtwork,
  type SaveArtworkResult,
} from "../application/save-artwork";
import type { EditorImage, EditorImageKind } from "../domain/editor-model";
import type { UploadRefusal } from "../domain/media-pipeline";
import { roomForPlate } from "../domain/room-for-plate";
import {
  createSupabaseArtworkEditorStore,
  listEditorImages,
} from "../infrastructure/supabase-artwork-editor-store";
import { createSupabaseImageStore } from "../infrastructure/supabase-image-store";
import { createSharpProcessor } from "../infrastructure/sharp-image-processor";
import {
  createMediaStore,
  createOriginalStore,
  createUploadSigner,
} from "../infrastructure/supabase-storage";
import { getArtistSession, STUDIO_LOGIN_PATH } from "../server/auth";

/**
 * Server Actions of the artwork editor. Every one starts with the artist check
 * (a Server Action is a public endpoint, whatever page calls it) and writes
 * with the artist session, so RLS is the second lock.
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const KINDS: readonly EditorImageKind[] = ["main", "process", "detail"];

async function requireArtistAction() {
  const artist = await getArtistSession();
  if (!artist) redirect(STUDIO_LOGIN_PATH);
  return artist;
}

/** Public pages read these tags; expire them so the site updates at once. */
function expirePublicSite() {
  updateTag("artworks");
  updateTag("collections");
  revalidatePath("/studio/artworks");
}

function pipelineDeps(
  db: Parameters<typeof createSupabaseImageStore>[0],
): PipelineDeps {
  return {
    images: createSupabaseImageStore(db),
    originals: createOriginalStore(),
    media: createMediaStore(),
    processor: createSharpProcessor(),
  };
}

export type SaveActionResult =
  SaveArtworkResult | { ok: false; kind: "failed" };

/** Saves the editor form (create when `id` is null) and refreshes the public site. */
export async function saveArtworkAction(
  id: string | null,
  form: unknown,
  imageTexts: unknown,
): Promise<SaveActionResult> {
  const artist = await requireArtistAction();
  if (id !== null && !UUID.test(id)) return { ok: false, kind: "notFound" };
  try {
    const result = await saveArtwork(
      {
        store: createSupabaseArtworkEditorStore(artist.db),
        randomSuffix: () => crypto.randomUUID().slice(0, 6),
        now: () => new Date(),
        roomFor: roomForPlate,
      },
      { id, form, imageTexts },
    );
    if (!result.ok) return result;
    // Downloads switched on after the main image exists: make the files now.
    await ensureDownloads(pipelineDeps(artist.db), result.id).catch(
      () => undefined,
    );
    expirePublicSite();
    return result;
  } catch {
    return { ok: false, kind: "failed" };
  }
}

export type UploadRequestResult =
  | { ok: true; imageId: string; path: string; token: string }
  | { ok: false; reason: UploadRefusal | "notFound" | "failed" };

/** A one-time signed URL for uploading an original straight to the private bucket. */
export async function requestImageUploadAction(
  artworkId: string,
  file: { contentType: string; size: number },
): Promise<UploadRequestResult> {
  const artist = await requireArtistAction();
  if (!UUID.test(artworkId)) return { ok: false, reason: "notFound" };
  try {
    return await requestImageUpload(
      {
        images: createSupabaseImageStore(artist.db),
        signer: createUploadSigner(artist.db),
        newId: () => crypto.randomUUID(),
      },
      {
        artworkId,
        contentType: String(file?.contentType ?? ""),
        size: Number(file?.size),
      },
    );
  } catch {
    return { ok: false, reason: "failed" };
  }
}

export type PicturesResult =
  { ok: true; images: EditorImage[] } | { ok: false; reason: string };

function isKind(value: unknown): value is EditorImageKind {
  return KINDS.includes(value as EditorImageKind);
}

/** After the browser's upload: makes the derivatives and records the image. */
export async function finalizeImageUploadAction(
  artworkId: string,
  kind: string,
  path: string,
): Promise<PicturesResult> {
  const artist = await requireArtistAction();
  if (!UUID.test(artworkId) || !isKind(kind) || typeof path !== "string") {
    return { ok: false, reason: "invalid" };
  }
  try {
    const result = await finalizeImageUpload(pipelineDeps(artist.db), {
      artworkId,
      kind,
      path,
    });
    if (!result.ok) return result;
    expirePublicSite();
    return { ok: true, images: await listEditorImages(artist.db, artworkId) };
  } catch {
    return { ok: false, reason: "failed" };
  }
}

/** Deletes one image with its files. */
export async function removeImageAction(
  artworkId: string,
  imageId: string,
): Promise<PicturesResult> {
  const artist = await requireArtistAction();
  if (!UUID.test(artworkId) || !UUID.test(imageId)) {
    return { ok: false, reason: "invalid" };
  }
  try {
    const result = await removeImage(pipelineDeps(artist.db), {
      artworkId,
      imageId,
    });
    if (!result.ok) return result;
    expirePublicSite();
    return { ok: true, images: await listEditorImages(artist.db, artworkId) };
  } catch {
    return { ok: false, reason: "failed" };
  }
}

/** Persists the order of the process or detail images. */
export async function reorderImagesAction(
  artworkId: string,
  kind: string,
  ids: string[],
): Promise<PicturesResult> {
  const artist = await requireArtistAction();
  if (
    !UUID.test(artworkId) ||
    !isKind(kind) ||
    !Array.isArray(ids) ||
    !ids.every((id) => typeof id === "string" && UUID.test(id))
  ) {
    return { ok: false, reason: "invalid" };
  }
  try {
    const result = await reorderImages(pipelineDeps(artist.db), {
      artworkId,
      kind,
      ids,
    });
    if (!result.ok) return result;
    expirePublicSite();
    return { ok: true, images: await listEditorImages(artist.db, artworkId) };
  } catch {
    return { ok: false, reason: "failed" };
  }
}
