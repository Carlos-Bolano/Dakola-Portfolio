/** Width of the Open Graph card, in pixels. */
export const OG_WIDTH = 1200;

/**
 * Storage path of the derivative to use in an Open Graph card: the smallest
 * one that covers the card width, else the largest. Null when there is none
 * (the card then falls back to the branded, image-less design).
 */
export function chooseOgImagePath(
  variants: Readonly<Record<string, string>> | undefined,
): string | null {
  const candidates = Object.entries(variants ?? {})
    .map(([width, path]) => ({ width: Number(width), path }))
    .filter(
      ({ width, path }) =>
        Number.isInteger(width) && width > 0 && path.trim() !== "",
    )
    .sort((a, b) => a.width - b.width);
  const wide = candidates.find((c) => c.width >= OG_WIDTH);
  return (wide ?? candidates[candidates.length - 1])?.path ?? null;
}
