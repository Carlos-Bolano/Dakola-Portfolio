import { LOCALES } from "@/shared/i18n/locale";
import { decideCollectionDelete } from "../domain/collection-delete";
import {
  validateCollectionForm,
  type CollectionFormErrorCode,
} from "../domain/collection-form";
import { orderToSort, sameIdSet } from "../domain/reorder";
import type { CollectionAdminStore } from "./admin-ports";
import { UniqueConflictError } from "./ports";

export type CollectionErrors = Partial<
  Record<string, CollectionFormErrorCode | "taken">
>;

export type SaveCollectionResult =
  | { readonly ok: true; readonly id: string; readonly created: boolean }
  | {
      readonly ok: false;
      readonly kind: "invalid";
      readonly errors: CollectionErrors;
    }
  | { readonly ok: false; readonly kind: "notFound" };

/**
 * Validates and stores the collection editor form. A new collection starts as
 * a hidden draft at the end of the order. Nothing is written when the form is
 * invalid, a slug is taken, or the cover is not one of its own artworks.
 */
export async function saveCollection(
  store: CollectionAdminStore,
  input: { id: string | null; form: unknown },
): Promise<SaveCollectionResult> {
  const parsed = validateCollectionForm(input.form);
  if (!parsed.ok) return { ok: false, kind: "invalid", errors: parsed.errors };
  const draft = parsed.value;

  if (input.id && !(await store.exists(input.id))) {
    return { ok: false, kind: "notFound" };
  }

  const errors: Record<string, "taken" | "invalid"> = {};
  for (const locale of LOCALES) {
    const owner = await store.slugOwner(
      locale,
      draft.translations[locale].slug,
    );
    if (owner && owner !== input.id) errors[`${locale}.slug`] = "taken";
  }
  if (draft.coverArtworkId !== null) {
    const own = input.id ? await store.artworkIdsOf(input.id) : [];
    if (!own.includes(draft.coverArtworkId)) errors.coverArtworkId = "invalid";
  }
  if (Object.keys(errors).length > 0) {
    return { ok: false, kind: "invalid", errors };
  }

  try {
    if (!input.id) {
      const id = await store.create({
        draft,
        displayOrder: await store.nextDisplayOrder(),
      });
      return { ok: true, id, created: true };
    }
    await store.update(input.id, draft);
    return { ok: true, id: input.id, created: false };
  } catch (error) {
    if (error instanceof UniqueConflictError) {
      return { ok: false, kind: "invalid", errors: { form: "taken" } };
    }
    throw error;
  }
}

export type ReorderResult =
  { readonly ok: true } | { readonly ok: false; readonly reason: "invalid" };

/** Persists the order of every collection; `ids` must be exactly the current ones. */
export async function reorderCollections(
  store: CollectionAdminStore,
  ids: readonly string[],
): Promise<ReorderResult> {
  if (!sameIdSet(await store.listIds(), ids)) {
    return { ok: false, reason: "invalid" };
  }
  await store.setDisplayOrder(orderToSort(ids));
  return { ok: true };
}

export type PublishResult =
  | { readonly ok: true }
  | { readonly ok: false; readonly reason: "notFound" | "needsName" };

/** Shows or hides a collection. Showing one needs an English name; hiding is always allowed. */
export async function setCollectionPublished(
  store: CollectionAdminStore,
  input: { id: string; published: boolean },
): Promise<PublishResult> {
  if (!(await store.exists(input.id))) return { ok: false, reason: "notFound" };
  if (input.published && !(await store.hasEnglishName(input.id))) {
    return { ok: false, reason: "needsName" };
  }
  await store.setPublished(input.id, input.published);
  return { ok: true };
}

export type DeleteCollectionResult =
  | { readonly ok: true }
  | { readonly ok: false; readonly reason: "notFound" }
  | {
      readonly ok: false;
      readonly reason: "hasArtworks";
      readonly artworkCount: number;
    };

/** Deletes an empty collection; one that still holds artworks is refused. */
export async function deleteCollection(
  store: CollectionAdminStore,
  input: { id: string },
): Promise<DeleteCollectionResult> {
  if (!(await store.exists(input.id))) return { ok: false, reason: "notFound" };
  const decision = decideCollectionDelete(
    (await store.artworkIdsOf(input.id)).length,
  );
  if (!decision.allowed) {
    return {
      ok: false,
      reason: decision.reason,
      artworkCount: decision.artworkCount,
    };
  }
  if (!(await store.remove(input.id))) return { ok: false, reason: "notFound" };
  return { ok: true };
}
