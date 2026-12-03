import {
  barShares,
  rankBy,
  sumDaily,
  topByViews,
} from "@/modules/analytics/domain/aggregate";
import { rangeStart, type Range } from "@/modules/analytics/domain/range";
import { buildTrend, peakOf } from "@/modules/analytics/domain/trend";
import { createSupabaseAnalyticsReader } from "@/modules/analytics/infrastructure/supabase-analytics-reader";
import { titleOf } from "../domain/dashboard";
import { formatCount, formatDay } from "../domain/today-label";
import { loadDashboardSource } from "../infrastructure/supabase-dashboard-store";
import { fill, getStudioMessages } from "../messages";
import { requireArtist } from "../server/auth";
import { getStudioLocale } from "../server/locale";
import styles from "./Analytics.module.css";
import { BarList } from "./BarList";
import { RangeSwitch } from "./RangeSwitch";
import { StatCards } from "./StatCards";
import { TrendChart } from "./TrendChart";

const BAR_COUNT = 4;

/** Views and downloads for a range: totals, a trend, and the two top lists. */
export async function AnalyticsView({ range }: { range: Range }) {
  const { db } = await requireArtist();
  const locale = await getStudioLocale();
  const t = getStudioMessages(locale);
  const a = t.analytics;
  const now = new Date();
  const since = rangeStart(range, now);
  const reader = createSupabaseAnalyticsReader(db);

  const [source, totals, daily] = await Promise.all([
    loadDashboardSource(db),
    reader.artworkTotals(since),
    reader.daily(since),
  ]);
  const titles = new Map(
    source.artworks.map((artwork) => [
      artwork.id,
      titleOf(artwork, locale) ?? t.artworks.untitled,
    ]),
  );
  const sums = sumDaily(daily);
  const top = topByViews(totals);

  const points = buildTrend(daily, range, now);
  const peak = peakOf(points);
  const day = (from: string, to: string) =>
    from === to
      ? formatDay(from, locale)
      : `${formatDay(from, locale)} – ${formatDay(to, locale)}`;
  const summary = peak
    ? fill(a.trendSummary, {
        views: formatCount(sums.views, locale),
        day: day(peak.from, peak.to),
        peak: formatCount(peak.views, locale),
      })
    : a.trendEmpty;

  const barItems = (metric: "views" | "downloads") => {
    const ranked = rankBy(totals, metric, BAR_COUNT).filter((row) =>
      titles.has(row.artworkId),
    );
    const shares = barShares(ranked.map((row) => row[metric]));
    return ranked.map((row, i) => ({
      id: row.artworkId,
      title: titles.get(row.artworkId) ?? t.artworks.untitled,
      count: formatCount(row[metric], locale),
      share: shares[i] ?? 0,
    }));
  };

  return (
    <div className={styles.page}>
      <div className={styles.head}>
        <h1 className={styles.title}>{a.title}</h1>
        <RangeSwitch label={a.rangeLabel} labels={a.ranges} current={range} />
      </div>

      <StatCards
        compact
        items={[
          {
            key: "views",
            label: a.stats.views,
            value: formatCount(sums.views, locale),
          },
          {
            key: "downloads",
            label: a.stats.downloads,
            value: formatCount(sums.downloads, locale),
          },
          {
            key: "top",
            label: a.stats.top,
            value: top
              ? (titles.get(top.artworkId) ?? t.artworks.untitled)
              : a.noTop,
          },
        ]}
      />

      <section aria-labelledby="trend-title">
        <h2 id="trend-title" className={styles.heading}>
          {a.trendTitle}
        </h2>
        <TrendChart
          points={points}
          rows={points.map((point) => ({
            period: day(point.from, point.to),
            views: formatCount(point.views, locale),
          }))}
          labels={{
            summary,
            period: a.trendTable.period,
            views: a.trendTable.views,
          }}
        />
      </section>

      <div className={styles.columns}>
        <BarList
          id="most-viewed"
          title={a.mostViewed}
          color="var(--color-petrol)"
          empty={a.nothingYet}
          items={barItems("views")}
        />
        <BarList
          id="most-downloaded"
          title={a.mostDownloaded}
          color="var(--color-burnt-orange)"
          empty={a.nothingYet}
          items={barItems("downloads")}
        />
      </div>
    </div>
  );
}
