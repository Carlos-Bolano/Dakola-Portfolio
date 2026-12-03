/** A copy of the list with one item moved; out-of-range moves change nothing. */
export function moveItem<T>(
  items: readonly T[],
  from: number,
  to: number,
): T[] {
  const copy = [...items];
  const inRange = (i: number) =>
    Number.isInteger(i) && i >= 0 && i < copy.length;
  if (!inRange(from) || !inRange(to) || from === to) return copy;
  const [moved] = copy.splice(from, 1);
  copy.splice(to, 0, moved as T);
  return copy;
}

/** Moves an id one step up (-1) or down (+1); it stays put at the ends. */
export function moveId(
  ids: readonly string[],
  id: string,
  delta: -1 | 1,
): string[] {
  const from = ids.indexOf(id);
  if (from === -1) return [...ids];
  return moveItem(ids, from, from + delta);
}

/** The sort value of each id: its position, from zero. */
export function orderToSort(
  ids: readonly string[],
): { id: string; sort: number }[] {
  return ids.map((id, sort) => ({ id, sort }));
}

export function sameOrder(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((id, i) => id === b[i]);
}

/** True when both lists hold exactly the same ids (any order, no repeats). */
export function sameIdSet(
  current: readonly string[],
  proposed: readonly string[],
): boolean {
  return (
    current.length === proposed.length &&
    new Set(proposed).size === proposed.length &&
    proposed.every((id) => current.includes(id))
  );
}
