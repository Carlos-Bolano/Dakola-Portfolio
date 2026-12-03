import { describe, expect, it } from "vitest";
import { buildTrend, peakOf, trendGeometry } from "./trend";

const now = new Date("2026-12-03T15:00:00Z");

describe("buildTrend", () => {
  it("has one point per day of a 7 day range, with zeros for quiet days", () => {
    const points = buildTrend(
      [
        { day: "2026-12-01", views: 4, downloads: 1 },
        { day: "2026-12-03", views: 9, downloads: 0 },
      ],
      "7",
      now,
    );
    expect(points.map((p) => p.from)).toEqual([
      "2026-11-27",
      "2026-11-28",
      "2026-11-29",
      "2026-11-30",
      "2026-12-01",
      "2026-12-02",
      "2026-12-03",
    ]);
    expect(points.map((p) => p.views)).toEqual([0, 0, 0, 0, 4, 0, 9]);
    expect(points.every((p) => p.from === p.to)).toBe(true);
  });

  it("has 30 daily points for a 30 day range and ignores older days", () => {
    const points = buildTrend(
      [
        { day: "2026-10-01", views: 99, downloads: 0 },
        { day: "2026-12-03", views: 2, downloads: 0 },
      ],
      "30",
      now,
    );
    expect(points).toHaveLength(30);
    expect(points[0]?.from).toBe("2026-11-04");
    expect(points.at(-1)).toEqual({
      from: "2026-12-03",
      to: "2026-12-03",
      views: 2,
    });
    expect(points.reduce((sum, p) => sum + p.views, 0)).toBe(2);
  });

  it("starts all time at the first day with data", () => {
    const points = buildTrend(
      [
        { day: "2026-11-30", views: 1, downloads: 0 },
        { day: "2026-12-02", views: 5, downloads: 0 },
      ],
      "all",
      now,
    );
    expect(points.map((p) => [p.from, p.views])).toEqual([
      ["2026-11-30", 1],
      ["2026-12-01", 0],
      ["2026-12-02", 5],
      ["2026-12-03", 0],
    ]);
  });

  it("is a single zero point for all time without data", () => {
    expect(buildTrend([], "all", now)).toEqual([
      { from: "2026-12-03", to: "2026-12-03", views: 0 },
    ]);
  });

  it("groups a long history into weeks and keeps every view", () => {
    const days = [
      { day: "2026-01-01", views: 3, downloads: 0 },
      { day: "2026-01-08", views: 4, downloads: 0 },
      { day: "2026-12-03", views: 5, downloads: 0 },
    ];
    const points = buildTrend(days, "all", now);
    expect(points.length).toBeLessThan(62);
    expect(points[0]).toEqual({
      from: "2026-01-01",
      to: "2026-01-07",
      views: 3,
    });
    expect(points[1]).toEqual({
      from: "2026-01-08",
      to: "2026-01-14",
      views: 4,
    });
    expect(points.at(-1)?.to).toBe("2026-12-03");
    expect(points.reduce((sum, p) => sum + p.views, 0)).toBe(12);
  });
});

describe("peakOf", () => {
  it("is the busiest point, the earliest on a tie, or null when nothing was viewed", () => {
    const point = (from: string, views: number) => ({ from, to: from, views });
    expect(peakOf([point("a", 1), point("b", 7), point("c", 7)])?.from).toBe(
      "b",
    );
    expect(peakOf([point("a", 0), point("b", 0)])).toBeNull();
    expect(peakOf([])).toBeNull();
  });
});

describe("trendGeometry", () => {
  const point = (views: number) => ({ from: "x", to: "x", views });

  it("scales to the busiest point inside a 600 by 160 box", () => {
    const { line, area } = trendGeometry([point(0), point(10), point(5)]);
    expect(line).toBe("0,150 300,20 600,85");
    expect(area).toBe("0,160 0,150 300,20 600,85 600,160");
  });

  it("draws a flat line along the bottom when every point is zero", () => {
    expect(trendGeometry([point(0), point(0)]).line).toBe("0,150 600,150");
  });

  it("stretches a single point across the chart", () => {
    expect(trendGeometry([point(4)]).line).toBe("0,20 600,20");
  });

  it("is empty without points", () => {
    expect(trendGeometry([])).toEqual({ line: "", area: "" });
  });
});
