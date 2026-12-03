import type { ArtworkRecord } from "@/modules/artworks/domain/artwork";
import type { CollectionRecord } from "@/modules/collections/domain/collection";
import { publishedInOrder } from "@/modules/collections/domain/published";
import type { SketchRecord } from "@/modules/sketchbook/domain/sketch";

/**
 * What the home page shows is derived from content, never stored: there is no
 * "featured" flag in the schema. These rules are deterministic so the page is
 * stable between rebuilds. Phase 5 (Studio) can later expose explicit choices
 * (a pinned artwork, a curated list) and replace these functions.
 */
export const FEATURED_COLLECTIONS_LIMIT = 4;
export const SELECTED_WORLDS_LIMIT = 7;
export const SKETCH_PREVIEW_LIMIT = 5;

function time(value: string | null): number {
  const parsed = value ? Date.parse(value) : NaN;
  return Number.isNaN(parsed) ? Number.NEGATIVE_INFINITY : parsed;
}

/** Published artworks, newest publication first (ties: higher plate number first). */
export function mostRecentFirst(
  artworks: readonly ArtworkRecord[],
): ArtworkRecord[] {
  return artworks
    .filter((r) => r.artwork.status === "published")
    .sort((a, b) => {
      const [ta, tb] = [
        time(a.artwork.publishedAt),
        time(b.artwork.publishedAt),
      ];
      if (ta !== tb) return tb > ta ? 1 : -1;
      return b.artwork.plateNo - a.artwork.plateNo;
    });
}

/**
 * The big artwork of the hero: the cover of the first published collection
 * (by display order) whose cover is a published artwork, otherwise the most
 * recent published artwork.
 */
export function pickFeaturedArtwork(
  collections: readonly CollectionRecord[],
  artworks: readonly ArtworkRecord[],
): ArtworkRecord | null {
  const published = artworks.filter((r) => r.artwork.status === "published");
  for (const { collection } of publishedInOrder(collections)) {
    const cover = published.find(
      (r) => r.artwork.id === collection.coverArtworkId,
    );
    if (cover) return cover;
  }
  return mostRecentFirst(published)[0] ?? null;
}

/** The first published collections by display order, skipping empty ones. */
export function pickFeaturedCollections(
  collections: readonly CollectionRecord[],
  limit: number = FEATURED_COLLECTIONS_LIMIT,
): CollectionRecord[] {
  return publishedInOrder(collections)
    .filter((c) => c.artworkCount > 0)
    .slice(0, Math.max(0, limit));
}

/** The most recent published artworks, leaving out the hero artwork. */
export function pickSelectedWorlds(
  artworks: readonly ArtworkRecord[],
  featuredId: string | null,
  limit: number = SELECTED_WORLDS_LIMIT,
): ArtworkRecord[] {
  return mostRecentFirst(artworks)
    .filter((r) => r.artwork.id !== featuredId)
    .slice(0, Math.max(0, limit));
}

/** The first published sketches by sort order. */
export function pickSketchPreview(
  sketches: readonly SketchRecord[],
  limit: number = SKETCH_PREVIEW_LIMIT,
): SketchRecord[] {
  return sketches
    .filter((s) => s.sketch.published)
    .sort((a, b) => a.sketch.sort - b.sketch.sort)
    .slice(0, Math.max(0, limit));
}
