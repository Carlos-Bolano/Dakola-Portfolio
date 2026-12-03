import type { CollectionRecord } from "./collection";

/** Published collections by display order: the order of the chapters. */
export function publishedInOrder(
  collections: readonly CollectionRecord[],
): CollectionRecord[] {
  return collections
    .filter((c) => c.collection.published)
    .sort((a, b) => a.collection.displayOrder - b.collection.displayOrder);
}
