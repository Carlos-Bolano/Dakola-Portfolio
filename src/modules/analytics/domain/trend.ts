import type { DailyCount } from "./aggregate";
import { rangeStart, type Range } from "./range";

/** Views over `from`..`to` (inclusive UTC days, `YYYY-MM-DD`); one day or a week. */
export interface TrendPoint {
  readonly from: string;
  readonly to: string;
  readonly views: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;
/** Longer than about two months of daily points turns into weekly points. */
const MAX_DAILY_POINTS = 62;
const WEEK_DAYS = 7;

function toDay(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

function parseDay(day: string): number {
  return Date.parse(`${day}T00:00:00Z`);
}

/**
 * Views per day across the range, quiet days included (as zero). All time
 * starts at the first day with data and, when that is long ago, is grouped
 * into weeks so the chart stays readable.
 */
export function buildTrend(
  days: readonly DailyCount[],
  range: Range,
  now: Date,
): TrendPoint[] {
  const today = parseDay(toDay(now.getTime()));
  const views = new Map<string, number>();
  for (const day of days)
    views.set(day.day, (views.get(day.day) ?? 0) + day.views);

  const rangeFrom = rangeStart(range, now);
  const first =
    rangeFrom?.getTime() ??
    Math.min(today, ...days.map((day) => parseDay(day.day)));

  const daily: TrendPoint[] = [];
  for (let ms = first; ms <= today; ms += DAY_MS) {
    const day = toDay(ms);
    daily.push({ from: day, to: day, views: views.get(day) ?? 0 });
  }
  if (daily.length <= MAX_DAILY_POINTS) return daily;

  const weekly: TrendPoint[] = [];
  for (let i = 0; i < daily.length; i += WEEK_DAYS) {
    const week = daily.slice(i, i + WEEK_DAYS);
    weekly.push({
      from: week[0]!.from,
      to: week[week.length - 1]!.to,
      views: week.reduce((sum, point) => sum + point.views, 0),
    });
  }
  return weekly;
}

/** The busiest point (the earliest on a tie); null when nothing was viewed. */
export function peakOf(points: readonly TrendPoint[]): TrendPoint | null {
  let peak: TrendPoint | null = null;
  for (const point of points) {
    if (point.views > 0 && (peak === null || point.views > peak.views)) {
      peak = point;
    }
  }
  return peak;
}

const WIDTH = 600;
const HEIGHT = 160;
const BASELINE = 150;
const DRAWABLE = 130;

/**
 * SVG polyline and area points inside a 600 by 160 viewBox (the design's
 * chart): the busiest point sits 20 from the top, zero sits on the baseline.
 */
export function trendGeometry(points: readonly TrendPoint[]): {
  line: string;
  area: string;
} {
  if (points.length === 0) return { line: "", area: "" };
  const max = Math.max(0, ...points.map((point) => point.views));
  const y = (value: number) =>
    Math.round(BASELINE - (max === 0 ? 0 : (value / max) * DRAWABLE));
  const coordinates =
    points.length === 1
      ? [
          [0, y(points[0]!.views)],
          [WIDTH, y(points[0]!.views)],
        ]
      : points.map((point, i) => [
          Math.round((i * WIDTH) / (points.length - 1)),
          y(point.views),
        ]);
  const line = coordinates.map(([x, yy]) => `${x},${yy}`).join(" ");
  return { line, area: `0,${HEIGHT} ${line} ${WIDTH},${HEIGHT}` };
}
