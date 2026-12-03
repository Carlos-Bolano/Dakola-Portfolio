import type { ArtworkRecord } from "./artwork";

/**
 * Artworks to suggest after the current one: siblings in the same collection
 * first, then the rest. Each group follows list order starting after the
 * current artwork and wrapping around, so the result is deterministic.
 */
export function selectMoreWorlds(
  ordered: readonly ArtworkRecord[],
  currentId: string,
  limit: number,
): ArtworkRecord[] {
  const index = ordered.findIndex((r) => r.artwork.id === currentId);
  const current = index === -1 ? undefined : ordered[index];
  const start = index === -1 ? 0 : index + 1;
  const walk = [...ordered.slice(start), ...ordered.slice(0, start)].filter(
    (r) => r.artwork.id !== currentId,
  );
  const collectionId = current?.artwork.collectionId ?? null;
  const siblings = walk.filter(
    (r) => collectionId !== null && r.artwork.collectionId === collectionId,
  );
  const others = walk.filter((r) => !siblings.includes(r));
  return [...siblings, ...others].slice(0, Math.max(0, limit));
}
