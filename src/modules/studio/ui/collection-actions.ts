"use server";

import { revalidatePath, updateTag } from "next/cache";
import {
  deleteCollection,
  reorderCollections,
  saveCollection,
  setCollectionPublished,
  type CollectionErrors,
} from "../application/collections";
import type { StudioCollection } from "../domain/collection-admin-model";
import {
  createSupabaseCollectionAdminStore,
  listCollectionsForStudio,
} from "../infrastructure/supabase-collection-admin-store";
import { requireArtistAction, UUID } from "../server/action-guard";

/** Public pages read these tags; expire them so the site updates at once. */
function expirePublicSite() {
  updateTag("collections");
  updateTag("artworks");
  revalidatePath("/studio/collections");
}

export type CollectionsResult =
  | { ok: true; collections: StudioCollection[]; id?: string }
  | { ok: false; kind: "invalid"; errors: CollectionErrors }
  | { ok: false; kind: "hasArtworks"; artworkCount: number }
  | { ok: false; kind: "needsName" | "notFound" | "failed" };

/** Saves the editor form (create when `id` is null). */
export async function saveCollectionAction(
  id: string | null,
  form: unknown,
): Promise<CollectionsResult> {
  const artist = await requireArtistAction();
  if (id !== null && !UUID.test(id)) return { ok: false, kind: "notFound" };
  try {
    const result = await saveCollection(
      createSupabaseCollectionAdminStore(artist.db),
      { id, form },
    );
    if (!result.ok) return result;
    expirePublicSite();
    return {
      ok: true,
      id: result.id,
      collections: await listCollectionsForStudio(artist.db),
    };
  } catch {
    return { ok: false, kind: "failed" };
  }
}

/** Persists the order of every collection (the full list of ids, in order). */
export async function reorderCollectionsAction(
  ids: string[],
): Promise<CollectionsResult> {
  const artist = await requireArtistAction();
  if (!Array.isArray(ids) || !ids.every((id) => UUID.test(String(id)))) {
    return { ok: false, kind: "failed" };
  }
  try {
    const result = await reorderCollections(
      createSupabaseCollectionAdminStore(artist.db),
      ids,
    );
    if (!result.ok) return { ok: false, kind: "failed" };
    expirePublicSite();
    return { ok: true, collections: await listCollectionsForStudio(artist.db) };
  } catch {
    return { ok: false, kind: "failed" };
  }
}

/** Shows or hides one collection on the public site. */
export async function setCollectionPublishedAction(
  id: string,
  published: boolean,
): Promise<CollectionsResult> {
  const artist = await requireArtistAction();
  if (!UUID.test(String(id)) || typeof published !== "boolean") {
    return { ok: false, kind: "notFound" };
  }
  try {
    const result = await setCollectionPublished(
      createSupabaseCollectionAdminStore(artist.db),
      { id, published },
    );
    if (!result.ok) return { ok: false, kind: result.reason };
    expirePublicSite();
    return { ok: true, collections: await listCollectionsForStudio(artist.db) };
  } catch {
    return { ok: false, kind: "failed" };
  }
}

/** Deletes an empty collection; one that still holds artworks is refused. */
export async function deleteCollectionAction(
  id: string,
): Promise<CollectionsResult> {
  const artist = await requireArtistAction();
  if (!UUID.test(String(id))) return { ok: false, kind: "notFound" };
  try {
    const result = await deleteCollection(
      createSupabaseCollectionAdminStore(artist.db),
      { id },
    );
    if (!result.ok) {
      return result.reason === "hasArtworks"
        ? { ok: false, kind: "hasArtworks", artworkCount: result.artworkCount }
        : { ok: false, kind: result.reason };
    }
    expirePublicSite();
    return { ok: true, collections: await listCollectionsForStudio(artist.db) };
  } catch {
    return { ok: false, kind: "failed" };
  }
}
