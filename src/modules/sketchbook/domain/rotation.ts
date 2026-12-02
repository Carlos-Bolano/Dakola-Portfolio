/** FNV-1a 32-bit hash. */
function hash(input: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/**
 * Fixed tilt in degrees for a sketch card: magnitude in [1, 2], never 0, sign
 * either way. Derived only from the id, so it never changes and is never edited.
 */
export function sketchRotation(sketchId: string): number {
  const h = hash(sketchId);
  const sign = h & 1 ? 1 : -1;
  const magnitude = 1 + ((h >>> 1) % 101) / 100;
  return sign * magnitude;
}
