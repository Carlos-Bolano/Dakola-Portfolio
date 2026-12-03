import { describe, expect, it } from "vitest";
import {
  barShares,
  rankBy,
  sumDaily,
  topByViews,
  type ArtworkTotals,
  type DailyCount,
} from "./aggregate";

const totals: ArtworkTotals[] = [
  { artworkId: "b", views: 40, downloads: 3 },
  { artworkId: "a", views: 40, downloads: 9 },
  { artworkId: "c", views: 7, downloads: 0 },
  { artworkId: "d", views: 0, downloads: 12 },
  { artworkId: "e", views: 0, downloads: 0 },
];

describe("sumDaily", () => {
  it("adds views and downloads over every day", () => {
    const days: DailyCount[] = [
      { day: "2026-12-01", views: 3, downloads: 1 },
      { day: "2026-12-02", views: 0, downloads: 2 },
      { day: "2026-12-03", views: 5, downloads: 0 },
    ];
    expect(sumDaily(days)).toEqual({ views: 8, downloads: 3 });
  });

  it("is zero without data", () => {
    expect(sumDaily([])).toEqual({ views: 0, downloads: 0 });
  });
});

describe("rankBy", () => {
  it("orders by the metric, highest first, breaking ties by artwork id", () => {
    expect(rankBy(totals, "views", 10).map((t) => t.artworkId)).toEqual([
      "a",
      "b",
      "c",
    ]);
    expect(rankBy(totals, "downloads", 10).map((t) => t.artworkId)).toEqual([
      "d",
      "a",
      "b",
    ]);
  });

  it("drops artworks without any of that metric and honours the limit", () => {
    expect(rankBy(totals, "views", 2).map((t) => t.artworkId)).toEqual([
      "a",
      "b",
    ]);
    expect(rankBy([], "views", 4)).toEqual([]);
  });

  it("does not change its input", () => {
    const copy = totals.map((t) => ({ ...t }));
    rankBy(totals, "views", 3);
    expect(totals).toEqual(copy);
  });
});

describe("topByViews", () => {
  it("is the most viewed artwork, or null when nothing was viewed", () => {
    expect(topByViews(totals)?.artworkId).toBe("a");
    expect(topByViews([{ artworkId: "x", views: 0, downloads: 4 }])).toBeNull();
    expect(topByViews([])).toBeNull();
  });
});

describe("barShares", () => {
  it("scales values to a percentage of the largest", () => {
    expect(barShares([40, 20, 10])).toEqual([100, 50, 25]);
  });

  it("keeps a visible sliver for tiny non-zero values", () => {
    expect(barShares([1000, 1])).toEqual([100, 2]);
  });

  it("is all zero when there is nothing", () => {
    expect(barShares([0, 0])).toEqual([0, 0]);
    expect(barShares([])).toEqual([]);
  });
});
