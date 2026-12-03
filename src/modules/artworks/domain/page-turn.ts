export type TurnDirection = "prev" | "next";

/** How far the new page travels while it fades in (px), as in the design. */
const TURN_DISTANCE = 24;
/** A remembered turn older than this belongs to some other navigation. */
const MAX_AGE_MS = 5000;

/** Next arrives from the right, previous from the left. */
export function turnOffset(direction: TurnDirection): number {
  return direction === "next" ? TURN_DISTANCE : -TURN_DISTANCE;
}

export function serializeTurn(direction: TurnDirection, now: number): string {
  return `${direction}:${now}`;
}

export function parseTurn(
  raw: string | null,
  now: number,
  maxAgeMs: number = MAX_AGE_MS,
): TurnDirection | null {
  if (!raw) return null;
  const [direction, stamp] = raw.split(":");
  const at = Number(stamp);
  if (direction !== "prev" && direction !== "next") return null;
  if (!Number.isFinite(at) || now - at > maxAgeMs || now < at) return null;
  return direction;
}
