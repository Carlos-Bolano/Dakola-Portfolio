export interface Box {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

/** A remembered click older than this belongs to some other navigation. */
const MAX_AGE_MS = 5000;

export function serializeExpand(id: string, box: Box, now: number): string {
  const { left, top, width, height } = box;
  return JSON.stringify({ id, left, top, width, height, at: now });
}

/** The plate box clicked for this artwork, or null when none applies. */
export function parseExpand(
  raw: string | null,
  id: string,
  now: number,
  maxAgeMs: number = MAX_AGE_MS,
): Box | null {
  if (!raw) return null;
  let value: Record<string, unknown>;
  try {
    value = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return null;
  }
  const { left, top, width, height, at } = value;
  if (value.id !== id) return null;
  if (
    typeof left !== "number" ||
    typeof top !== "number" ||
    typeof width !== "number" ||
    typeof height !== "number" ||
    typeof at !== "number"
  ) {
    return null;
  }
  if (width <= 0 || height <= 0) return null;
  if (now < at || now - at > maxAgeMs) return null;
  return { left, top, width, height };
}

/** Translation and scale that make the `to` box look like the `from` box. */
export function flipFrom(from: Box, to: Box) {
  return {
    dx: from.left - to.left,
    dy: from.top - to.top,
    sx: from.width / to.width,
    sy: from.height / to.height,
  };
}
