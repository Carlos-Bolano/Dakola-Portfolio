"use server";

import { revalidatePath, updateTag } from "next/cache";
import {
  finalizeSketchUpload,
  removeSketch,
  reorderSketches,
  requestSketchUpload,
  saveSketch,
  type SketchPipelineDeps,
} from "../application/sketches";
import type { UploadRefusal } from "../domain/media-pipeline";
import { roomForPlate } from "../domain/room-for-plate";
import type { StudioSketch } from "../domain/sketch-admin-model";
import type { SketchErrors } from "../domain/sketch-form";
import { createSharpProcessor } from "../infrastructure/sharp-image-processor";
import {
  createSupabaseSketchStore,
  listSketchesForStudio,
} from "../infrastructure/supabase-sketch-store";
import {
  createMediaStore,
  createOriginalStore,
  createUploadSigner,
} from "../infrastructure/supabase-storage";
import { requireArtistAction, UUID } from "../server/action-guard";

/** Public pages read these tags; expire them so the site updates at once. */
function expirePublicSite() {
  updateTag("sketches");
  revalidatePath("/studio/sketchbook");
}

function pipelineDeps(
  db: Parameters<typeof createSupabaseSketchStore>[0],
): SketchPipelineDeps {
  return {
    sketches: createSupabaseSketchStore(db),
    originals: createOriginalStore(),
    media: createMediaStore(),
    processor: createSharpProcessor(),
  };
}

export type SketchUploadRequest =
  | { ok: true; path: string; token: string }
  | { ok: false; reason: UploadRefusal | "failed" };

/** A one-time signed URL for uploading a new sketch's original to the private bucket. */
export async function requestSketchUploadAction(file: {
  contentType: string;
  size: number;
}): Promise<SketchUploadRequest> {
  const artist = await requireArtistAction();
  try {
    const result = await requestSketchUpload(
      {
        signer: createUploadSigner(artist.db),
        newId: () => crypto.randomUUID(),
      },
      {
        contentType: String(file?.contentType ?? ""),
        size: Number(file?.size),
      },
    );
    if (!result.ok) return result;
    return { ok: true, path: result.path, token: result.token };
  } catch {
    return { ok: false, reason: "failed" };
  }
}

export type SketchesResult =
  | { ok: true; sketches: StudioSketch[] }
  | { ok: false; kind: "invalid"; errors: SketchErrors }
  | { ok: false; kind: string };

/** After the browser's upload: makes the derivatives and creates the sketch. */
export async function finalizeSketchUploadAction(
  path: string,
  texts: unknown,
): Promise<SketchesResult> {
  const artist = await requireArtistAction();
  if (typeof path !== "string") return { ok: false, kind: "invalidPath" };
  try {
    const result = await finalizeSketchUpload(
      { ...pipelineDeps(artist.db), roomFor: roomForPlate },
      { path, texts },
    );
    if (!result.ok) {
      return result.reason === "invalid"
        ? { ok: false, kind: "invalid", errors: result.errors }
        : { ok: false, kind: result.reason };
    }
    expirePublicSite();
    return { ok: true, sketches: await listSketchesForStudio(artist.db) };
  } catch {
    return { ok: false, kind: "failed" };
  }
}

/** Saves the edit form of one sketch. */
export async function saveSketchAction(
  id: string,
  form: unknown,
): Promise<SketchesResult> {
  const artist = await requireArtistAction();
  if (!UUID.test(String(id))) return { ok: false, kind: "notFound" };
  try {
    const result = await saveSketch(createSupabaseSketchStore(artist.db), {
      id,
      form,
    });
    if (!result.ok) return result;
    expirePublicSite();
    return { ok: true, sketches: await listSketchesForStudio(artist.db) };
  } catch {
    return { ok: false, kind: "failed" };
  }
}

/** Persists the order of every sketch (the full list of ids, in order). */
export async function reorderSketchesAction(
  ids: string[],
): Promise<SketchesResult> {
  const artist = await requireArtistAction();
  if (!Array.isArray(ids) || !ids.every((id) => UUID.test(String(id)))) {
    return { ok: false, kind: "failed" };
  }
  try {
    const result = await reorderSketches(
      createSupabaseSketchStore(artist.db),
      ids,
    );
    if (!result.ok) return { ok: false, kind: "failed" };
    expirePublicSite();
    return { ok: true, sketches: await listSketchesForStudio(artist.db) };
  } catch {
    return { ok: false, kind: "failed" };
  }
}

/** Deletes one sketch with its files. */
export async function removeSketchAction(id: string): Promise<SketchesResult> {
  const artist = await requireArtistAction();
  if (!UUID.test(String(id))) return { ok: false, kind: "notFound" };
  try {
    const result = await removeSketch(pipelineDeps(artist.db), id);
    if (!result.ok) return { ok: false, kind: result.reason };
    expirePublicSite();
    return { ok: true, sketches: await listSketchesForStudio(artist.db) };
  } catch {
    return { ok: false, kind: "failed" };
  }
}
