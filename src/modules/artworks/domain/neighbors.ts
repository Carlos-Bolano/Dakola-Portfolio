import type { ArtworkRecord } from "./artwork";

/** Previous and next artwork in list order, wrapping around the ends. */
export function findNeighbors(
  ordered: readonly ArtworkRecord[],
  id: string,
): { previous: ArtworkRecord | null; next: ArtworkRecord | null } {
  const index = ordered.findIndex((record) => record.artwork.id === id);
  if (index === -1 || ordered.length < 2) return { previous: null, next: null };
  return {
    previous: ordered[(index - 1 + ordered.length) % ordered.length] ?? null,
    next: ordered[(index + 1) % ordered.length] ?? null,
  };
}
