/** Aspect ratios an artwork or sketch can have (CSS `aspect-ratio` syntax without spaces). */
export const RATIOS = ["3/4", "1/1", "4/3", "2/3"] as const;

export type Ratio = (typeof RATIOS)[number];

const RATIO_VALUES: Readonly<Record<Ratio, number>> = {
  "3/4": 3 / 4,
  "1/1": 1,
  "4/3": 4 / 3,
  "2/3": 2 / 3,
};

/** The allowed ratio nearest to width / height, or null without valid dimensions. */
export function ratioFromDimensions(
  width: number | null,
  height: number | null,
): Ratio | null {
  if (!width || !height || width <= 0 || height <= 0) return null;
  const actual = Math.log(width / height);
  let best: Ratio = RATIOS[0];
  let bestDistance = Infinity;
  for (const ratio of RATIOS) {
    const distance = Math.abs(Math.log(RATIO_VALUES[ratio]) - actual);
    if (distance < bestDistance) {
      best = ratio;
      bestDistance = distance;
    }
  }
  return best;
}
