export interface ArtworkTotals {
  readonly artworkId: string;
  readonly views: number;
  readonly downloads: number;
}

/** Counts for one UTC calendar day (`YYYY-MM-DD`). Days without events are absent. */
export interface DailyCount {
  readonly day: string;
  readonly views: number;
  readonly downloads: number;
}

export type Metric = "views" | "downloads";

export function sumDaily(days: readonly DailyCount[]): {
  views: number;
  downloads: number;
} {
  let views = 0;
  let downloads = 0;
  for (const day of days) {
    views += day.views;
    downloads += day.downloads;
  }
  return { views, downloads };
}

/** Highest first, ties by artwork id so the order never flickers; zeros are left out. */
export function rankBy(
  totals: readonly ArtworkTotals[],
  metric: Metric,
  limit: number,
): ArtworkTotals[] {
  return totals
    .filter((t) => t[metric] > 0)
    .sort(
      (a, b) =>
        b[metric] - a[metric] ||
        (a.artworkId < b.artworkId ? -1 : a.artworkId > b.artworkId ? 1 : 0),
    )
    .slice(0, limit);
}

export function topByViews(
  totals: readonly ArtworkTotals[],
): ArtworkTotals | null {
  return rankBy(totals, "views", 1)[0] ?? null;
}

/** Bar widths as whole percentages of the largest value; a non-zero value never vanishes. */
export function barShares(values: readonly number[]): number[] {
  const max = Math.max(0, ...values);
  if (max === 0) return values.map(() => 0);
  return values.map((value) =>
    value === 0 ? 0 : Math.max(2, Math.round((value / max) * 100)),
  );
}
