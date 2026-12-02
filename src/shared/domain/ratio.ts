/** Aspect ratios an artwork or sketch can have (CSS `aspect-ratio` syntax without spaces). */
export const RATIOS = ["3/4", "1/1", "4/3", "2/3"] as const;

export type Ratio = (typeof RATIOS)[number];
