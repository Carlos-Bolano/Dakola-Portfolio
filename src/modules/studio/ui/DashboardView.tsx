import Link from "next/link";
import type { CSSProperties } from "react";
import { rankBy, sumDaily } from "@/modules/analytics/domain/aggregate";
import { createSupabaseAnalyticsReader } from "@/modules/analytics/infrastructure/supabase-analytics-reader";
import { buildPublicMediaUrl } from "@/modules/media/domain/public-url";
import { Hat } from "@/shared/design-system";
import { ROOM_BLOCK_COLOR } from "@/shared/design-system/rooms";
import { getSupabaseEnv } from "@/shared/supabase/env";
import {
  buildActivity,
  recentWork,
  titleOf,
  type ActivityItem,
} from "../domain/dashboard";
import { formatCount, todayLabel } from "../domain/today-label";
import { loadDashboardSource } from "../infrastructure/supabase-dashboard-store";
import { fill, getStudioMessages, type StudioMessages } from "../messages";
import { requireArtist } from "../server/auth";
import { getStudioLocale } from "../server/locale";
import styles from "./DashboardView.module.css";
import { StatCards } from "./StatCards";

const RECENT_COUNT = 4;
const TOP_COUNT = 4;

function activityText(
  item: ActivityItem,
  t: StudioMessages,
  locale: "en" | "es",
): string {
  const a = t.dashboard.activity;
  const untitled = t.artworks.untitled;
  switch (item.kind) {
    case "top":
      return fill(a.top, {
        title: item.title ?? untitled,
        views: formatCount(item.views, locale),
        downloads: formatCount(item.downloads, locale),
      });
    case "published": {
      const title = item.title ?? untitled;
      if (item.daysAgo === 0) return fill(a.publishedToday, { title });
      if (item.daysAgo === 1) return fill(a.publishedYesterday, { title });
      return fill(a.publishedDaysAgo, { title, days: String(item.daysAgo) });
    }
    case "missingLanguage":
      return fill(a.missingLanguage, {
        title: item.title ?? untitled,
        language: t.dashboard.languages[item.language],
      });
    case "draftCollection":
      return fill(a.draftCollection, { name: item.name ?? untitled });
  }
}

/** The studio home: totals, recent work, top work and a short activity feed. */
export async function DashboardView() {
  const { db } = await requireArtist();
  const locale = await getStudioLocale();
  const t = getStudioMessages(locale);
  const d = t.dashboard;
  const now = new Date();
  const reader = createSupabaseAnalyticsReader(db);

  const [source, totals, daily] = await Promise.all([
    loadDashboardSource(db),
    reader.artworkTotals(null),
    reader.daily(null),
  ]);
  const sums = sumDaily(daily);
  const { url } = getSupabaseEnv();
  const byId = new Map(source.artworks.map((a) => [a.id, a]));

  const recent = recentWork(source.artworks, RECENT_COUNT);
  const top = rankBy(totals, "views", TOP_COUNT).flatMap((row) => {
    const artwork = byId.get(row.artworkId);
    return artwork ? [{ row, artwork }] : [];
  });
  const activity = buildActivity({
    artworks: source.artworks,
    collections: source.collections,
    totals,
    locale,
    now,
  });

  return (
    <div className={styles.page}>
      <div>
        <p className={styles.date}>{todayLabel(now, locale)}</p>
        <h1 className={styles.title}>{d.greeting}</h1>
      </div>

      <StatCards
        items={[
          {
            key: "illustrations",
            label: d.stats.illustrations,
            value: formatCount(source.artworks.length, locale),
          },
          {
            key: "views",
            label: d.stats.views,
            value: formatCount(sums.views, locale),
          },
          {
            key: "downloads",
            label: d.stats.downloads,
            value: formatCount(sums.downloads, locale),
          },
        ]}
      />

      <div className={styles.columns}>
        <section aria-labelledby="dash-recent">
          <h2 id="dash-recent" className={styles.heading}>
            {d.recentTitle}
          </h2>
          {recent.length === 0 ? (
            <p className={styles.empty}>{d.recentEmpty}</p>
          ) : (
            <ul className={styles.recent} data-testid="dashboard-recent">
              {recent.map((artwork) => {
                const title = titleOf(artwork, locale) ?? t.artworks.untitled;
                return (
                  <li key={artwork.id}>
                    <Link
                      href={`/studio/artworks/${artwork.id}`}
                      className={styles.recentLink}
                    >
                      <span
                        aria-hidden="true"
                        className={styles.thumb}
                        style={
                          {
                            "--block": ROOM_BLOCK_COLOR[artwork.room],
                          } as CSSProperties
                        }
                      >
                        {artwork.thumbnailPath ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={buildPublicMediaUrl(
                              url,
                              artwork.thumbnailPath,
                            )}
                            alt=""
                            loading="lazy"
                          />
                        ) : null}
                      </span>
                      <span className={styles.recentTitle}>{title}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section aria-labelledby="dash-top">
          <h2 id="dash-top" className={styles.heading}>
            {d.topTitle}
          </h2>
          {top.length === 0 ? (
            <p className={styles.empty}>{d.topEmpty}</p>
          ) : (
            <ol className={styles.top} data-testid="dashboard-top">
              {top.map(({ row, artwork }) => (
                <li key={artwork.id}>
                  <span className={styles.topTitle}>
                    {titleOf(artwork, locale) ?? t.artworks.untitled}
                  </span>
                  <span className={styles.topMeta}>
                    {fill(d.topMeta, {
                      views: formatCount(row.views, locale),
                      downloads: formatCount(row.downloads, locale),
                    })}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      <section aria-labelledby="dash-activity">
        <h2 id="dash-activity" className={styles.heading}>
          {d.activityTitle}
        </h2>
        {activity.length === 0 ? (
          <p className={styles.empty}>{d.activityEmpty}</p>
        ) : (
          <ul className={styles.activity} data-testid="dashboard-activity">
            {activity.map((item) => (
              <li key={item.kind}>
                <Hat
                  name="party"
                  size={14}
                  wobble={false}
                  className={styles.hat}
                />
                {activityText(item, t, locale)}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
