import type { ArtworkTotals } from "@/modules/analytics/domain/aggregate";
import { topByViews } from "@/modules/analytics/domain/aggregate";
import type { ArtworkStatus } from "@/modules/artworks/domain/artwork";
import { isArtworkLocaleComplete } from "@/modules/artworks/domain/completeness";
import type { Room } from "@/shared/design-system/rooms";
import { isBlank } from "@/shared/i18n/fallback";
import { LOCALES, otherLocale, type Locale } from "@/shared/i18n/locale";

export interface DashboardArtwork {
  readonly id: string;
  readonly status: ArtworkStatus;
  readonly room: Room;
  readonly createdAt: string;
  readonly publishedAt: string | null;
  /** Smallest public variant of the main image, if one exists. */
  readonly thumbnailPath: string | null;
  readonly translations: Partial<
    Record<Locale, { title: string; description: string; story: string }>
  >;
}

export interface DashboardCollection {
  readonly id: string;
  readonly published: boolean;
  readonly createdAt: string;
  readonly names: Partial<Record<Locale, string>>;
}

/** The artwork's title in the studio language, else the other language, else null. */
export function titleOf(
  artwork: DashboardArtwork,
  locale: Locale,
): string | null {
  for (const l of [locale, otherLocale(locale)]) {
    const title = artwork.translations[l]?.title;
    if (!isBlank(title)) return title as string;
  }
  return null;
}

function nameOf(
  collection: DashboardCollection,
  locale: Locale,
): string | null {
  for (const l of [locale, otherLocale(locale)]) {
    const name = collection.names[l];
    if (!isBlank(name)) return name as string;
  }
  return null;
}

/** Newest artworks first (drafts included): what the artist worked on lately. */
export function recentWork(
  artworks: readonly DashboardArtwork[],
  limit: number,
): DashboardArtwork[] {
  return [...artworks]
    .sort(
      (a, b) =>
        Date.parse(b.createdAt) - Date.parse(a.createdAt) ||
        (a.id < b.id ? -1 : 1),
    )
    .slice(0, limit);
}

export type ActivityItem =
  | {
      kind: "top";
      title: string | null;
      views: number;
      downloads: number;
    }
  | { kind: "published"; title: string | null; daysAgo: number }
  | { kind: "missingLanguage"; title: string | null; language: Locale }
  | { kind: "draftCollection"; name: string | null };

const DAY_MS = 24 * 60 * 60 * 1000;
/** A publish older than this is no longer news. */
const RECENT_PUBLISH_DAYS = 30;

export interface ActivityInput {
  readonly artworks: readonly DashboardArtwork[];
  readonly collections: readonly DashboardCollection[];
  /** All-time totals per artwork. */
  readonly totals: readonly ArtworkTotals[];
  readonly locale: Locale;
  readonly now: Date;
  readonly limit?: number;
}

/**
 * A short, honest feed derived from what is stored (there is no event log of
 * edits): the top work, the latest publish, a published artwork that still
 * lacks a language, and the newest draft collection. Missing pieces are skipped.
 */
export function buildActivity(input: ActivityInput): ActivityItem[] {
  const { artworks, collections, totals, locale, now } = input;
  const items: ActivityItem[] = [];
  const byId = new Map(artworks.map((a) => [a.id, a]));

  const top = topByViews(totals);
  const topArtwork = top ? byId.get(top.artworkId) : undefined;
  if (top && topArtwork) {
    items.push({
      kind: "top",
      title: titleOf(topArtwork, locale),
      views: top.views,
      downloads: top.downloads,
    });
  }

  const published = artworks.filter(
    (a) => a.status === "published" && a.publishedAt !== null,
  );
  const lastPublished = [...published].sort(
    (a, b) => Date.parse(b.publishedAt!) - Date.parse(a.publishedAt!),
  )[0];
  if (lastPublished) {
    const daysAgo = Math.max(
      0,
      Math.floor(
        (now.getTime() - Date.parse(lastPublished.publishedAt!)) / DAY_MS,
      ),
    );
    if (daysAgo <= RECENT_PUBLISH_DAYS) {
      items.push({
        kind: "published",
        title: titleOf(lastPublished, locale),
        daysAgo,
      });
    }
  }

  for (const artwork of recentWork(
    artworks.filter((a) => a.status === "published"),
    artworks.length,
  )) {
    const language = LOCALES.find(
      (l) => !isArtworkLocaleComplete(artwork.translations[l]),
    );
    if (language) {
      items.push({
        kind: "missingLanguage",
        title: titleOf(artwork, locale),
        language,
      });
      break;
    }
  }

  const draft = [...collections]
    .filter((c) => !c.published)
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))[0];
  if (draft)
    items.push({ kind: "draftCollection", name: nameOf(draft, locale) });

  return items.slice(0, input.limit ?? 4);
}
