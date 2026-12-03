export const RANGES = ["7", "30", "all"] as const;
export type Range = (typeof RANGES)[number];

export const DEFAULT_RANGE: Range = "30";

const DAY_MS = 24 * 60 * 60 * 1000;

/** The range from a query value; anything unknown is the default. */
export function parseRange(value: unknown): Range {
  return RANGES.find((range) => range === value) ?? DEFAULT_RANGE;
}

/**
 * First instant of the range: the start of the UTC day `n - 1` days ago, so
 * "7 days" is today plus the six days before it. Null for all time.
 */
export function rangeStart(range: Range, now: Date): Date | null {
  if (range === "all") return null;
  const days = Number(range);
  const today = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate(),
  );
  return new Date(today - (days - 1) * DAY_MS);
}
