import type { ArtworkRecord } from "@/modules/artworks/domain/artwork";
import type { CollectionRecord } from "./collection";

/** The cover artwork (or the first one) and the remaining artworks in order. */
export function pickFeatured(
  artworks: readonly ArtworkRecord[],
  coverArtworkId: string | null,
): { featured: ArtworkRecord | null; rest: ArtworkRecord[] } {
  const cover = artworks.find((r) => r.artwork.id === coverArtworkId);
  const featured = cover ?? artworks[0] ?? null;
  return {
    featured,
    rest: artworks.filter((r) => r !== featured),
  };
}

/** The collection after the given one in display order, wrapping around. */
export function nextCollection(
  ordered: readonly CollectionRecord[],
  currentId: string,
): CollectionRecord | null {
  const index = ordered.findIndex((c) => c.collection.id === currentId);
  if (index === -1 || ordered.length < 2) return null;
  return ordered[(index + 1) % ordered.length] ?? null;
}
