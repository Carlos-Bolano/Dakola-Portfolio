export type CollectionDeleteDecision =
  | { readonly allowed: true }
  | {
      readonly allowed: false;
      readonly reason: "hasArtworks";
      readonly artworkCount: number;
    };

/**
 * A collection that still holds artworks is never deleted: removing it would
 * silently pull those artworks out of their chapter on the public site. The
 * artist moves them elsewhere first (one clear step), then deletes.
 */
export function decideCollectionDelete(
  artworkCount: number,
): CollectionDeleteDecision {
  if (artworkCount > 0) {
    return { allowed: false, reason: "hasArtworks", artworkCount };
  }
  return { allowed: true };
}
