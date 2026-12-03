export interface SrcSet {
  readonly srcSet: string;
  /** Fallback `src`: the largest variant. */
  readonly src: string;
}

/**
 * Builds `srcset` from image variants (width in px mapped to a storage path).
 * Returns null when there is no usable variant.
 */
export function buildSrcSet(
  variants: Readonly<Record<string, string>>,
  toUrl: (path: string) => string,
): SrcSet | null {
  const candidates = Object.entries(variants)
    .map(([width, path]) => ({ width: Number(width), path }))
    .filter(
      ({ width, path }) =>
        Number.isInteger(width) && width > 0 && path.trim() !== "",
    )
    .sort((a, b) => a.width - b.width);
  const largest = candidates[candidates.length - 1];
  if (!largest) return null;
  return {
    srcSet: candidates.map((c) => `${toUrl(c.path)} ${c.width}w`).join(", "),
    src: toUrl(largest.path),
  };
}
